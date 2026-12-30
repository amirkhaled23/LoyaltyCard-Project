import { NextResponse } from "next/server";
import { markInvoicePaid } from "@/lib/billing";
import { createAdminClient } from "@/lib/supabase/server";
import { hmacMatches, paymobConfig, transactionHmac } from "@/lib/paymob";

/**
 * Paymob calls this when a payment finishes. The HMAC is the whole security
 * story: without a matching signature the body is just a stranger's JSON, so
 * nothing is marked paid.
 *
 * Paymob sends the signature either as `?hmac=...` on the URL (Accept / Unified
 * Checkout default) or as `body.hmac`, and places the invoice id in
 * `special_reference` or `order.merchant_order_id`.
 */
type CallbackBody = {
  obj?: Record<string, unknown> & {
    success?: boolean | string;
    amount_cents?: number | string;
    currency?: string;
    order?: {
      id?: number | string;
      merchant_order_id?: string;
      special_reference?: string;
    };
    special_reference?: string;
    payment_key_claims?: {
      extra?: {
        special_reference?: string;
      };
    };
  };
  hmac?: string;
};

const PLAN_CURRENCY = "EGP";

function truthy(value: unknown): boolean {
  return value === true || value === "true";
}

async function handle(request: Request) {
  const cfg = paymobConfig();
  if (!cfg.configured) {
    return NextResponse.json({ error: "paymob_not_configured" }, { status: 503 });
  }

  let body: CallbackBody;
  try {
    body = (await request.json()) as CallbackBody;
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const obj = body.obj;
  const signature =
    new URL(request.url).searchParams.get("hmac") || body.hmac || "";
  if (!obj || !signature) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const computed = transactionHmac(obj, cfg.hmac);
  if (!hmacMatches(signature, computed)) {
    console.warn("[Paymob] Callback with a bad HMAC rejected");
    return NextResponse.json({ error: "bad_hmac" }, { status: 401 });
  }

  if (!truthy(obj.success)) {
    // A declined card is an answer, not an error: record nothing, change nothing.
    return NextResponse.json({ ok: true, paid: false });
  }

  const invoiceId =
    (typeof obj.special_reference === "string" && obj.special_reference) ||
    (typeof obj.order?.merchant_order_id === "string" &&
      obj.order.merchant_order_id) ||
    (typeof obj.order?.special_reference === "string" &&
      obj.order.special_reference) ||
    (typeof obj.payment_key_claims?.extra?.special_reference === "string" &&
      obj.payment_key_claims.extra.special_reference) ||
    "";

  if (!invoiceId) {
    console.error("[Paymob] Callback with no invoice to credit");
    return NextResponse.json({ error: "no_invoice" }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data: invoice } = await admin
    .from("invoices")
    .select("id, amount_egp")
    .eq("id", invoiceId)
    .maybeSingle();

  if (!invoice) {
    return NextResponse.json({ error: "invoice_not_found" }, { status: 404 });
  }

  const currency = String(obj.currency || "").toUpperCase();
  if (currency && currency !== PLAN_CURRENCY) {
    console.warn("[Paymob] Callback in another currency:", currency);
    return NextResponse.json({ error: "currency_mismatch" }, { status: 400 });
  }

  const paidCents = Number(obj.amount_cents ?? 0);
  if (
    !Number.isFinite(paidCents) ||
    paidCents !== Number(invoice.amount_egp) * 100
  ) {
    console.warn("[Paymob] Callback amount mismatch", {
      paidCents,
      expected: Number(invoice.amount_egp) * 100,
    });
    return NextResponse.json({ error: "amount_mismatch" }, { status: 400 });
  }

  const result = await markInvoicePaid(invoice.id);
  if (!result.ok) {
    console.error("[Paymob] Mark paid failed:", result.error);
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({ ok: true, paid: true, paid_until: result.paidUntil });
}

export async function POST(request: Request) {
  return handle(request);
}

export async function GET(request: Request) {
  // Paymob retries with GET on some setups; the body is the same.
  return handle(request);
}
