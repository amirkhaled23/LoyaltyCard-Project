import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { SettingsForm } from "../settings/SettingsForm";
import { loadShopSettings } from "@/lib/shop-settings";

export const dynamic = "force-dynamic";

export default async function ProgramsPage() {
  const supabase = await createClient();
  const viewer = await getViewer(supabase);

  if (!viewer) redirect("/login");

  const loaded = await loadShopSettings(supabase, viewer.id);
  if (!loaded) redirect("/onboarding");

  return (
    <main className="min-h-dvh px-5 py-6 md:px-8 max-w-[980px] mx-auto space-y-6">
      <AppSubHeader titleEn="Programs" titleAr="البرامج" />

      {/* The counter QR and the staff screen belong to the programme: one is how
          a member joins, the other is how a visit gets counted. */}
      <div className="grid grid-cols-2 gap-3">
        <a
          href="/app/qr"
          className="h-12 rounded-[14px] bg-white border border-[#EAE4DC] text-[14px] font-semibold text-[#A8532A] flex items-center justify-center hover:border-[#A8532A]/40 transition-colors"
        >
          Print the counter QR
        </a>
        <a
          href={`/s/${loaded.shop.slug}`}
          className="h-12 rounded-[14px] bg-white border border-[#EAE4DC] text-[14px] font-semibold text-[#A8532A] flex items-center justify-center hover:border-[#A8532A]/40 transition-colors"
        >
          Open the staff screen
        </a>
      </div>
      <SettingsForm
        section="programs"
        previewQrSvg={loaded.previewQrSvg}
        shop={loaded.shop}
        ownerEmail={viewer.email || ""}
      />
    </main>
  );
}
