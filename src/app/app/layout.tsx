import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/AppNav";
import { createClient, getViewer } from "@/lib/supabase/server";
import { getShopSubscription } from "@/lib/billing";
import { isLockedOut } from "@/lib/subscription-gate";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Billing is always open: it is where an expired shop pays, so gating it
  // would lock the owner out of the only way back in.
  const pathname = (await headers()).get("x-pathname") || "";
  const alwaysOpen = pathname.startsWith("/app/billing");

  if (!alwaysOpen) {
    const supabase = await createClient();
    const viewer = await getViewer(supabase);
    if (viewer) {
      const { data: shop } = await supabase
        .from("shops")
        .select(
          "id, plan_id, subscription_status, trial_ends_at, paid_until, created_at"
        )
        .eq("owner_id", viewer.id)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (shop && isLockedOut(getShopSubscription(shop))) {
        redirect("/pay");
      }
    }
  }

  return (
    <div className="min-h-dvh bg-[#FBF8F4]">
      <AppNav />
      {children}
    </div>
  );
}
