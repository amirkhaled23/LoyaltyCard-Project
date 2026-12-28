import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/server";
import { getOrCreateOpenInvoice } from "@/lib/billing";
import { checkoutUrl, createIntention, paymobConfig } from "@/lib/paymob";
import { getSiteUrl } from "@/lib/env";

/**
 * The card option: the owner picks a plan, this creates the invoice and a
 * Paymob intention, and the owner is sent to the Unified Checkout. Nothing is
 * marked paid here - the callback does that, after the HMAC checks out.
 */
const bodySchema = z.object({
  planId: z.enum(["monthly", "yearly"]),
});

export async function POST(request: Request) {
  const cfg = paymobConfig();
  if (!cfg.configured) {
    return NextResponse.json({ error: "paymob_not_configured" }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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
  const { data: shop } = await admin
    .from("shops")
    .select("id, name, slug")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!shop) return NextResponse.json({ error: "no_shop" }, { status: 404 });

  const invoice = await getOrCreateOpenInvoice(shop.id, parsed.data.planId, "instapay");
  if (!invoice) return NextResponse.json({ error: "no_invoice" }, { status: 500 });

  const site = getSiteUrl();
  const intention = await createIntention({
    amountCents: Math.round(invoice.amount_egp * 100),
    reference: invoice.id,
    description: `Seal Cards subscription - ${parsed.data.planId}`,
    billing: {
      first_name: shop.name.slice(0, 40),
      last_name: "-",
      email: user.email || "owner@example.com",
      phone: "+201000000000",
    },
    notificationUrl: `${site}/api/paymob/callback`,
    // Our own return route, not the billing page: it verifies the signature
    // server-side before anything is marked paid.
    redirectionUrl: `${site}/api/paymob/return?invoice=${invoice.id}`,
  });

  if (!intention.ok || !intention.clientSecret) {
    return NextResponse.json(
      { error: intention.error || "paymob_failed" },
      { status: 502 }
    );
  }

  return NextResponse.json({
    invoice_id: invoice.id,
    checkout_url: checkoutUrl(cfg.publicKey, intention.clientSecret),
  });
}
