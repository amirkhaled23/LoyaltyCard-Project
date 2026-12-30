import { NextResponse } from "next/server";
import { markInvoicePaid } from "@/lib/billing";
import { createAdminClient } from "@/lib/supabase/server";
import { hmacMatches, inquireTransaction, paymobConfig, responseHmac } from "@/lib/paymob";
import { getSiteUrl } from "@/lib/env";

/**
 * Where Paymob sends the browser back after a card payment.
 *
 * The query string is only a hint: anyone can type success=true. So nothing is
 * marked paid unless the returned fields carry a signature Paymob's own HMAC
 * secret reproduces, and the amount on that signed payload matches the invoice
 * we are about to close. That is the same trust rule as the callback, applied
 * on the return path - which is the one path we know works, because the browser
 * takes it.
 *
 * Idempotent by construction: markInvoicePaid returns alreadyPaid for an invoice
 * that is already paid and extends nothing, so a refresh, a double return or a
 * late callback cannot add a second period.
 */
export const dynamic = "force-dynamic";

const PLAN_CURRENCY = "EGP";

function back(params: Record<string, string>): NextResponse {
  const url = new URL(`${getSiteUrl()}/app/billing`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return NextResponse.redirect(url, { status: 303 });
}

export async function GET(request: Request) {
  const cfg = paymobConfig();
  if (!cfg.configured) return back({ paid: "0", reason: "not_configured" });

  const query = new URL(request.url).searchParams;
  const invoiceId =
    query.get("invoice") || query.get("merchant_order_id") || "";
  const signature = query.get("hmac") || "";

  if (!invoiceId) return back({ paid: "0", reason: "no_invoice" });

  // Two ways to know the truth, in order of preference: the signature Paymob
  // puts on the return, or Paymob's own record of the transaction. The query
  // string on its own decides nothing.
  let succeeded = false;
  let paidCents = Number(query.get("amount_cents") || "0");
  let currency = (query.get("currency") || "").toUpperCase();

  let verifiedByHmac = false;
  if (signature) {
    const computed = responseHmac(query, cfg.hmac);
    if (hmacMatches(signature, computed)) {
      verifiedByHmac = true;
      succeeded = (query.get("success") || "").toLowerCase() === "true";
    } else {
      console.warn("[Paymob] Return HMAC mismatch — trying server inquiry");
    }
  }

  if (!verifiedByHmac) {
    const transactionId = query.get("id") || "";
    const inquiry = await inquireTransaction(transactionId);
    if (!inquiry) {
      return back({ paid: "0", reason: signature ? "bad_hmac" : "unverified" });
    }
    succeeded = inquiry.success === true;
    paidCents = inquiry.amountCents ?? 0;
    if (inquiry.currency) currency = inquiry.currency.toUpperCase();
  }

  if (!succeeded) return back({ paid: "0", reason: "declined" });

  const admin = createAdminClient();
  const { data: invoice } = await admin
    .from("invoices")
    .select("id, shop_id, amount_egp, status")
    .eq("id", invoiceId)
    .maybeSingle();
  if (!invoice) return back({ paid: "0", reason: "no_invoice" });

  if (currency && currency !== PLAN_CURRENCY) {
    console.warn("[Paymob] Return in another currency:", currency);
    return back({ paid: "0", reason: "currency" });
  }
  if (!Number.isFinite(paidCents) || paidCents !== Number(invoice.amount_egp) * 100) {
    console.warn("[Paymob] Return amount does not match the invoice", {
      paidCents,
      expected: Number(invoice.amount_egp) * 100,
    });
    return back({ paid: "0", reason: "amount" });
  }

  const result = await markInvoicePaid(invoice.id);
  if (!result.ok) {
    console.error("[Paymob] Mark paid from the return failed:", result.error);
    return back({ paid: "0", reason: result.error || "mark_failed" });
  }

  return back({ paid: "1" });
}
