import { redirect } from "next/navigation";
import { createAdminClient, createClient, getViewer } from "@/lib/supabase/server";
import { getViewerShop } from "@/lib/viewer-shop";
import { getShopSubscription, type InvoiceRecord } from "@/lib/billing";
import { BillingClient } from "./BillingClient";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const supabase = await createClient();
  const viewer = await getViewer(supabase);

  if (!viewer) redirect("/login");

  const shop = await getViewerShop(viewer.id);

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
