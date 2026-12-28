import { redirect } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  getOrCreateOpenInvoice,
  getPaymentEnvConfig,
  manualRailEnabled,
  type InvoiceRecord,
} from "@/lib/billing";
import { PayClient } from "./PayClient";
import { paymobConfig } from "@/lib/paymob";

export const dynamic = "force-dynamic";

export default async function PayPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: shop } = await supabase
    .from("shops")
    .select("id, name, slug, plan_id")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) {
    redirect("/onboarding");
  }

  // The plan picked on /pricing (and carried through sign-in and onboarding)
  // wins over whatever the shop was stored with, so /pay opens on the choice
  // the owner already made.
  const wanted = (await searchParams).plan;
  const initialPlan: "monthly" | "yearly" =
    wanted === "yearly" || wanted === "monthly"
      ? wanted
      : shop.plan_id === "yearly"
      ? "yearly"
      : "monthly";

  const initialInvoice = await getOrCreateOpenInvoice(shop.id, initialPlan);

  const admin = createAdminClient();
  const { data: invoices } = await admin
    .from("invoices")
    .select(
      "id, shop_id, plan_id, amount_egp, period_start, period_end, status, method, reference, created_at, paid_at"
    )
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: false });

  return (
    <PayClient
      shopName={shop.name}
      initialPlan={initialPlan}
      initialInvoice={initialInvoice}
      invoices={(invoices as InvoiceRecord[]) ?? []}
      paymentConfig={getPaymentEnvConfig()}
      cardEnabled={paymobConfig().configured}
      manualRail={manualRailEnabled()}
    />
  );
}
