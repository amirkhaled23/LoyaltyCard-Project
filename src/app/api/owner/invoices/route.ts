import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getOrCreateOpenInvoice } from "@/lib/billing";

async function getOwnerShop() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: shop } = await supabase
    .from("shops")
    .select("id, name, slug")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return shop;
}

export async function GET() {
  const shop = await getOwnerShop();
  if (!shop) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: invoices, error } = await admin
    .from("invoices")
    .select(
      "id, shop_id, plan_id, amount_egp, period_start, period_end, status, method, reference, created_at, paid_at"
    )
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[Billing] Fetch invoices error:", error);
    return NextResponse.json(
      { error: "Failed to load invoices" },
      { status: 500 }
    );
  }

  return NextResponse.json({ invoices: invoices ?? [] });
}

const createInvoiceSchema = z.object({
  planId: z.enum(["monthly", "yearly"]),
  method: z.enum(["instapay", "vodafone_cash"]).default("instapay"),
});

export async function POST(request: Request) {
  const shop = await getOwnerShop();
  if (!shop) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = createInvoiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan or method" }, { status: 400 });
  }

  const invoice = await getOrCreateOpenInvoice(
    shop.id,
    parsed.data.planId,
    parsed.data.method
  );

  if (!invoice) {
    return NextResponse.json(
      { error: "Could not create invoice" },
      { status: 500 }
    );
  }

  return NextResponse.json({ invoice });
}
