import { redirect } from "next/navigation";
import { createAdminClient, createClient, getViewer } from "@/lib/supabase/server";
import { getViewerShop } from "@/lib/viewer-shop";
import { getShopSubscription, type InvoiceRecord } from "@/lib/billing";
import { BillingClient } from "./BillingClient";

export const dynamic = "force-dynamic";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ paid?: string; reason?: string }>;
}) {
  const supabase = await createClient();
  const viewer = await getViewer();

  if (!viewer) redirect("/login");

  const shop = await getViewerShop(viewer.id);

  if (!shop) redirect("/onboarding");

  const subscription = getShopSubscription(shop);
  const { paid, reason } = await searchParams;
  const paymentNotice =
    paid === "1"
      ? ({ kind: "paid" } as const)
      : paid === "0"
      ? ({ kind: reason === "declined" ? "declined" : "unverified" } as const)
      : null;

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
      paymentNotice={paymentNotice}
    />
  );
}
