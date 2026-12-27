import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { SettingsForm } from "./SettingsForm";
import { SettingsQuickLinks } from "./SettingsQuickLinks";
import { loadShopSettings } from "@/lib/shop-settings";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await createClient();
  const viewer = await getViewer(supabase);

  if (!viewer) redirect("/login");

  const loaded = await loadShopSettings(supabase, viewer.id);
  if (!loaded) redirect("/onboarding");

  return (
    <main className="min-h-dvh px-5 py-6 md:px-8 max-w-[980px] mx-auto space-y-6">
      <AppSubHeader titleEn="Settings" titleAr="الإعدادات" />

      <SettingsQuickLinks slug={loaded.shop.slug} />

      <SettingsForm
        section="settings"
        previewQrSvg={loaded.previewQrSvg}
        shop={loaded.shop}
        ownerEmail={viewer.email || ""}
      />
    </main>
  );
}
