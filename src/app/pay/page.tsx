import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPaymentEnvConfig, manualRailEnabled } from "@/lib/billing";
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

  // No invoice is made here. Opening this page is looking at the price, not
  // starting a payment: the invoice is created when the owner presses pay (or
  // asks for transfer details), so a visit leaves nothing behind and a second
  // visit cannot make a second invoice.

  return (
    <PayClient
      shopName={shop.name}
      initialPlan={initialPlan}
      paymentConfig={getPaymentEnvConfig()}
      cardEnabled={paymobConfig().configured}
      manualRail={manualRailEnabled()}
    />
  );
}
