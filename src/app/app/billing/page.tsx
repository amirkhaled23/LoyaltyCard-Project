import { redirect } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getShopSubscription, type InvoiceRecord } from "@/lib/billing";
import { BillingClient } from "./BillingClient";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: shop } = await supabase
    .from("shops")
    .select(
      "id, name, plan_id, subscription_status, trial_ends_at, paid_until, created_at"
    )
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) redirect("/onboarding");

  const subscription = getShopSubscription(shop);

  const admin = createAdminClient();
  const { data: invoices } = await admin
    .from("invoices")
    .select(
      "id, shop_id, plan_id, amount_egp, period_start, period_end, status, method, reference, created_at, paid_at"
    )
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: false });

  return (
    <BillingClient
      shopName={shop.name}
      subscription={subscription}
      invoices={(invoices as InvoiceRecord[]) ?? []}
    />
  );
}
