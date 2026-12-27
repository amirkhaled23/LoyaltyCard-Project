import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { markInvoicePaid } from "@/lib/billing";
import { hmacMatches, paymobConfig, transactionHmac } from "@/lib/paymob";

/**
 * Paymob calls this when a payment finishes. The HMAC is the whole security
 * story: without a matching signature the body is just a stranger's JSON, so
 * nothing is marked paid.
 */
type CallbackBody = {
  obj?: Record<string, unknown> & {
    success?: boolean | string;
    order?: { id?: number | string };
    special_reference?: string;
  };
  hmac?: string;
};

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
  if (!obj || !body.hmac) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const computed = transactionHmac(obj, cfg.hmac);
  if (!hmacMatches(body.hmac, computed)) {
    console.warn("[Paymob] Callback with a bad HMAC rejected");
    return NextResponse.json({ error: "bad_hmac" }, { status: 401 });
  }

  if (!truthy(obj.success)) {
    // A declined card is an answer, not an error: record nothing, change nothing.
    return NextResponse.json({ ok: true, paid: false });
  }

  // The invoice id travels as the intention's special_reference.
  const invoiceId =
    typeof obj.special_reference === "string" ? obj.special_reference : "";

  const admin = createAdminClient();
  let resolvedId = invoiceId;

  if (!resolvedId && obj.order?.id) {
    const { data } = await admin
      .from("invoices")
      .select("id")
      .eq("paymob_order_id", String(obj.order.id))
      .maybeSingle();
    resolvedId = data?.id ?? "";
  }

  if (!resolvedId) {
    console.error("[Paymob] Callback with no invoice to credit");
    return NextResponse.json({ error: "no_invoice" }, { status: 404 });
  }

  const result = await markInvoicePaid(resolvedId);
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
