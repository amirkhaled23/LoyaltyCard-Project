import { createAdminClient } from "@/lib/supabase/server";
import { PLANS, TRIAL_DAYS } from "@/lib/plans";

export type SubscriptionStatus =
  | "trialing"
  | "active"
  | "past_due"
  | "expired"
  | "suspended";

export interface ShopBillingInput {
  id?: string;
  plan_id?: string | null;
  subscription_status?: string | null;
  trial_ends_at?: string | null;
  paid_until?: string | null;
  created_at?: string | null;
}

export interface ShopSubscriptionState {
  planId: "trial" | "monthly" | "yearly";
  status: SubscriptionStatus;
  trialEndsAt: string;
  trialDaysLeft: number;
  paidUntil: string | null;
  isExpired: boolean;
}

export interface InvoiceRecord {
  id: string;
  shop_id: string;
  plan_id: string;
  amount_egp: number;
  period_start: string;
  period_end: string;
  status: "draft" | "sent" | "paid" | "void";
  method: "instapay" | "vodafone_cash" | "manual";
  reference: string | null;
  created_at: string;
  paid_at: string | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function getShopSubscription(
  shop: ShopBillingInput,
  nowMs: number = Date.now()
): ShopSubscriptionState {
  const createdMs = shop.created_at ? new Date(shop.created_at).getTime() : nowMs;
  const fallbackTrialEndMs = createdMs + TRIAL_DAYS * DAY_MS;
  const trialEndMs = shop.trial_ends_at
    ? new Date(shop.trial_ends_at).getTime()
    : fallbackTrialEndMs;

  const paidUntilMs = shop.paid_until ? new Date(shop.paid_until).getTime() : null;
  const rawPlan = shop.plan_id;
  const planId: "trial" | "monthly" | "yearly" =
    rawPlan === "monthly" || rawPlan === "yearly" ? rawPlan : "trial";

  const rawStatus = shop.subscription_status;

  if (rawStatus === "suspended") {
    return {
      planId,
      status: "suspended",
      trialEndsAt: new Date(trialEndMs).toISOString(),
      trialDaysLeft: 0,
      paidUntil: shop.paid_until ?? null,
      isExpired: true,
    };
  }

  if (paidUntilMs && paidUntilMs > nowMs) {
    return {
      planId,
      status: "active",
      trialEndsAt: new Date(trialEndMs).toISOString(),
      trialDaysLeft: 0,
      paidUntil: shop.paid_until ?? null,
      isExpired: false,
    };
  }

  if (paidUntilMs && paidUntilMs <= nowMs) {
    return {
      planId,
      status: rawStatus === "past_due" ? "past_due" : "expired",
      trialEndsAt: new Date(trialEndMs).toISOString(),
      trialDaysLeft: 0,
      paidUntil: shop.paid_until ?? null,
      isExpired: true,
    };
  }

  const trialDaysLeft = Math.max(0, Math.ceil((trialEndMs - nowMs) / DAY_MS));
  const isExpired = trialEndMs <= nowMs;

  return {
    planId,
    status: isExpired ? "expired" : "trialing",
    trialEndsAt: new Date(trialEndMs).toISOString(),
    trialDaysLeft,
    paidUntil: null,
    isExpired,
  };
}

export function generateInvoiceRef(): string {
  const d = new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `INV-${y}${m}-${rand}`;
}

const INVOICE_COLUMNS =
  "id, shop_id, plan_id, amount_egp, period_start, period_end, status, method, reference, created_at, paid_at";

/**
 * The one invoice a shop has waiting for a plan.
 *
 * Two calls at the same moment - a double click, or a retry while the first is
 * still in flight - both used to read "nothing pending" before either wrote,
 * and both inserted, which left the owner with two identical invoices. So the
 * write is followed by a read of the whole pending set for that shop and plan:
 * the oldest one is the invoice, and anything else is voided. Every caller ends
 * up holding the same invoice, however many arrive at once.
 */
export async function getOrCreateOpenInvoice(
  shopId: string,
  planId: "monthly" | "yearly",
  method: "instapay" | "vodafone_cash" | "manual" = "instapay"
): Promise<InvoiceRecord | null> {
  const plan = PLANS.find((p) => p.id === planId);
  if (!plan) return null;

  const admin = createAdminClient();

  const readPending = async () => {
    const { data } = await admin
      .from("invoices")
      .select(INVOICE_COLUMNS)
      .eq("shop_id", shopId)
      .eq("plan_id", planId)
      .in("status", ["draft", "sent"])
      .order("created_at", { ascending: true });
    return (data as InvoiceRecord[] | null) ?? [];
  };

  let pending = await readPending();

  if (pending.length === 0) {
    const periodStart = new Date();
    const durationDays = planId === "yearly" ? 365 : 30;
    const periodEnd = new Date(periodStart.getTime() + durationDays * DAY_MS);

    const { error } = await admin.from("invoices").insert({
      shop_id: shopId,
      plan_id: planId,
      amount_egp: plan.priceEgp,
      period_start: periodStart.toISOString(),
      period_end: periodEnd.toISOString(),
      status: "sent",
      method,
      reference: generateInvoiceRef(),
    });
    if (error) {
      console.error("[Billing] Create invoice error:", error);
      return null;
    }
    pending = await readPending();
  }

  const keeper = pending[0];
  if (!keeper) return null;

  // Anything past the first is a duplicate from two callers racing, not a
  // second thing the owner asked for.
  const extras = pending.slice(1).map((invoice) => invoice.id);
  if (extras.length > 0) {
    await admin.from("invoices").update({ status: "void" }).in("id", extras);
  }

  if (keeper.method !== method) {
    const { data: updated } = await admin
      .from("invoices")
      .update({ method })
      .eq("id", keeper.id)
      .select(INVOICE_COLUMNS)
      .single();
    return (updated as InvoiceRecord) ?? keeper;
  }

  return keeper;
}

export function getPaymentEnvConfig() {
  const rawWhatsapp = (process.env.PAYMENT_WHATSAPP || "").replace(/\D/g, "");
  const whatsapp = rawWhatsapp.length >= 10 ? rawWhatsapp : null;
  const instapay = (process.env.INSTAPAY_HANDLE || "").trim() || null;
  const vodafoneCash = (process.env.VODAFONE_CASH_NUMBER || "").trim() || null;

  return { whatsapp, instapay, vodafoneCash };
}

/**
 * The transfer rail is a backup, not the headline. It is off unless someone
 * turns it on with PAYMENT_MANUAL_RAIL=on, and the pay page shows it anyway if
 * card payment is not configured, so there is never no way to pay at all.
 */
export function manualRailEnabled(): boolean {
  return (process.env.PAYMENT_MANUAL_RAIL || "").trim().toLowerCase() === "on";
}

/**
 * Confirming money is one path, whatever took it: the admin typing a reference,
 * or Paymob calling back. The invoice is marked paid and the shop's paid period
 * is extended from the later of now and whatever time it already has left, so
 * paying early never loses days.
 */
export async function markInvoicePaid(
  invoiceId: string,
  nowMs: number = Date.now()
): Promise<{ ok: boolean; alreadyPaid?: boolean; paidUntil?: string; error?: string }> {
  const admin = createAdminClient();
  const DAY_MS = 24 * 60 * 60 * 1000;

  const { data: invoice, error } = await admin
    .from("invoices")
    .select("id, shop_id, plan_id, status")
    .eq("id", invoiceId)
    .maybeSingle();

  if (error || !invoice) return { ok: false, error: "invoice_not_found" };
  if (invoice.status === "paid") return { ok: true, alreadyPaid: true };
  // A voided invoice is one we cancelled on purpose: paying against it would
  // grant a period nobody asked to buy.
  if (invoice.status === "void") return { ok: false, error: "invoice_void" };

  // Atomic compare-and-set: only transition from draft/sent to paid once so
  // concurrent Paymob callback + return requests can never double-extend.
  const { data: transitioned, error: markError } = await admin
    .from("invoices")
    .update({ status: "paid", paid_at: new Date(nowMs).toISOString() })
    .eq("id", invoice.id)
    .in("status", ["draft", "sent"])
    .select("id")
    .maybeSingle();
  if (markError) return { ok: false, error: "mark_failed" };
  if (!transitioned) return { ok: true, alreadyPaid: true };

  const { data: shop } = await admin
    .from("shops")
    .select("id, paid_until")
    .eq("id", invoice.shop_id)
    .maybeSingle();

  const paidUntilMs = shop?.paid_until ? new Date(shop.paid_until).getTime() : 0;
  const startMs = Math.max(nowMs, paidUntilMs);
  const days = invoice.plan_id === "yearly" ? 365 : 30;
  const paidUntil = new Date(startMs + days * DAY_MS).toISOString();

  const { error: shopError } = await admin
    .from("shops")
    .update({
      plan_id: invoice.plan_id,
      subscription_status: "active",
      paid_until: paidUntil,
    })
    .eq("id", invoice.shop_id);
  if (shopError) return { ok: false, error: "shop_update_failed" };

  return { ok: true, paidUntil };
}
