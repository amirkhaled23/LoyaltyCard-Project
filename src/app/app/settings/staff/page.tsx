import { redirect } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/env";
import { AppSubHeader } from "@/components/AppSubHeader";
import { StaffManagerClient } from "./StaffManagerClient";

export const dynamic = "force-dynamic";

export default async function StaffSettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: shop } = await supabase
    .from("shops")
    .select("id, name, slug")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) redirect("/onboarding");

  const admin = createAdminClient();
  const { data: staffList } = await admin
    .from("staff")
    .select("id, name, active, created_at, last_seen_at")
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: false });

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-5 py-6 md:px-8 max-w-3xl mx-auto space-y-6">
      <AppSubHeader titleEn="Staff" titleAr="الموظفين" />

      <StaffManagerClient
        shopName={shop.name}
        shopSlug={shop.slug}
        siteUrl={getSiteUrl()}
        initialStaff={staffList ?? []}
      />
    </main>
  );
}
