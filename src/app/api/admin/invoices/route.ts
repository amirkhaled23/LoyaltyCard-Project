import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { markInvoicePaid } from "@/lib/billing";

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

  const result = await markInvoicePaid(parsed.data.invoiceId);
  if (!result.ok) {
    const status = result.error === "invoice_not_found" ? 404 : 500;
    return NextResponse.json({ error: result.error }, { status });
  }
  return NextResponse.json({
    ok: true,
    already_paid: result.alreadyPaid ?? false,
    paid_until: result.paidUntil ?? null,
  });
}
