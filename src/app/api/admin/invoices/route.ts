import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * The one place money is confirmed. Protected by a key in the environment, not
 * by a shop session: this is the person running the shop's subscription, not
 * the shop.
 *
 *   curl -X POST https://<site>/api/admin/invoices \
 *     -H "x-admin-key: $BILLING_ADMIN_KEY" -H "content-type: application/json" \
 *     -d '{"action":"pending"}'
 *   curl ... -d '{"action":"mark_paid","invoiceId":"<uuid>"}'
 */
const DAY_MS = 24 * 60 * 60 * 1000;

const bodySchema = z.union([
  z.object({ action: z.literal("pending") }),
  z.object({
    action: z.literal("mark_paid"),
    invoiceId: z.string().uuid(),
    note: z.string().trim().max(200).optional(),
  }),
]);

function authorized(request: Request): boolean {
  const key = process.env.BILLING_ADMIN_KEY;
  if (!key) return false;
  return request.headers.get("x-admin-key") === key;
}

export async function POST(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const admin = createAdminClient();

  if (parsed.data.action === "pending") {
    const { data, error } = await admin
      .from("invoices")
      .select(
        "id, shop_id, plan_id, amount_egp, method, reference, status, created_at, shops(name, slug)"
      )
      .in("status", ["draft", "sent"])
      .order("created_at", { ascending: true });
    if (error) {
      console.error("[Billing] Pending list error:", error);
      return NextResponse.json({ error: "Failed to load" }, { status: 500 });
    }
    return NextResponse.json({ invoices: data ?? [] });
  }

  const { data: invoice, error: invoiceError } = await admin
    .from("invoices")
    .select("id, shop_id, plan_id, amount_egp, status, period_start, period_end")
    .eq("id", parsed.data.invoiceId)
    .maybeSingle();

  if (invoiceError || !invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }
  if (invoice.status === "paid") {
    return NextResponse.json({ ok: true, already_paid: true });
  }

  const nowMs = Date.now();
  const { data: shop } = await admin
    .from("shops")
    .select("id, paid_until")
    .eq("id", invoice.shop_id)
    .maybeSingle();

  // Paying early must not lose the days already bought: the new period starts
  // when the paid one ends, or now if it has already lapsed.
  const paidUntilMs = shop?.paid_until ? new Date(shop.paid_until).getTime() : 0;
  const startMs = Math.max(nowMs, paidUntilMs);
  const days = invoice.plan_id === "yearly" ? 365 : 30;
  const paidUntil = new Date(startMs + days * DAY_MS).toISOString();

  const { error: markError } = await admin
    .from("invoices")
    .update({ status: "paid", paid_at: new Date(nowMs).toISOString() })
    .eq("id", invoice.id);

  if (markError) {
    console.error("[Billing] Mark paid error:", markError);
    return NextResponse.json({ error: "Failed to mark paid" }, { status: 500 });
  }

  const { error: shopError } = await admin
    .from("shops")
    .update({
      plan_id: invoice.plan_id,
      subscription_status: "active",
      paid_until: paidUntil,
    })
    .eq("id", invoice.shop_id);

  if (shopError) {
    console.error("[Billing] Subscription update error:", shopError);
    return NextResponse.json(
      { error: "Invoice marked paid but the shop was not updated" },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, paid_until: paidUntil });
}
