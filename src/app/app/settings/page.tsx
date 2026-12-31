import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { SettingsForm } from "./SettingsForm";
import type { SettingsTabKey } from "./ShopSettingsTabs";
import { loadShopSettings } from "@/lib/shop-settings";

export const dynamic = "force-dynamic";

function asSettingsTab(raw: string | undefined): SettingsTabKey {
  if (raw === "branches" || raw === "links" || raw === "security") return raw;
  return "general";
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const supabase = await createClient();
  const viewer = await getViewer();

  if (!viewer) redirect("/login");

  const loaded = await loadShopSettings(supabase, viewer.id);
  if (!loaded) redirect("/onboarding");

  const sp = await searchParams;

  return (
    <main className="min-h-dvh px-5 py-6 md:px-8 max-w-[980px] mx-auto space-y-5">
      <AppSubHeader titleEn="Shop & Settings" titleAr="المحل والإعدادات" />

      <SettingsForm
        section="settings"
        initialTab={asSettingsTab(sp?.tab)}
        shop={loaded.shop}
        ownerEmail={viewer.email || ""}
      />
    </main>
  );
}
