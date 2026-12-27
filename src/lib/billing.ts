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

export async function getOrCreateOpenInvoice(
  shopId: string,
  planId: "monthly" | "yearly",
  method: "instapay" | "vodafone_cash" | "manual" = "instapay"
): Promise<InvoiceRecord | null> {
  const plan = PLANS.find((p) => p.id === planId);
  if (!plan) return null;

  const admin = createAdminClient();

  const { data: existing } = await admin
    .from("invoices")
    .select(
      "id, shop_id, plan_id, amount_egp, period_start, period_end, status, method, reference, created_at, paid_at"
    )
    .eq("shop_id", shopId)
    .eq("plan_id", planId)
    .in("status", ["draft", "sent"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing) {
    if (existing.method !== method) {
      const { data: updated } = await admin
        .from("invoices")
        .update({ method })
        .eq("id", existing.id)
        .select(
          "id, shop_id, plan_id, amount_egp, period_start, period_end, status, method, reference, created_at, paid_at"
        )
        .single();
      return (updated as InvoiceRecord) ?? (existing as InvoiceRecord);
    }
    return existing as InvoiceRecord;
  }

  const periodStart = new Date();
  const durationDays = planId === "yearly" ? 365 : 30;
  const periodEnd = new Date(periodStart.getTime() + durationDays * DAY_MS);

  const { data: created, error } = await admin
    .from("invoices")
    .insert({
      shop_id: shopId,
      plan_id: planId,
      amount_egp: plan.priceEgp,
      period_start: periodStart.toISOString(),
      period_end: periodEnd.toISOString(),
      status: "sent",
      method,
      reference: generateInvoiceRef(),
    })
    .select(
      "id, shop_id, plan_id, amount_egp, period_start, period_end, status, method, reference, created_at, paid_at"
    )
    .single();

  if (error) {
    console.error("[Billing] Create invoice error:", error);
    return null;
  }

  return created as InvoiceRecord;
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

  const { data: shop } = await admin
    .from("shops")
    .select("id, paid_until")
    .eq("id", invoice.shop_id)
    .maybeSingle();

  const paidUntilMs = shop?.paid_until ? new Date(shop.paid_until).getTime() : 0;
  const startMs = Math.max(nowMs, paidUntilMs);
  const days = invoice.plan_id === "yearly" ? 365 : 30;
  const paidUntil = new Date(startMs + days * DAY_MS).toISOString();

  const { error: markError } = await admin
    .from("invoices")
    .update({ status: "paid", paid_at: new Date(nowMs).toISOString() })
    .eq("id", invoice.id);
  if (markError) return { ok: false, error: "mark_failed" };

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
