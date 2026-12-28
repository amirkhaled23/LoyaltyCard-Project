import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { CardDesignForm } from "@/components/CardDesignForm";
import { loadShopSettings } from "@/lib/shop-settings";

export const dynamic = "force-dynamic";

export default async function ProgramsPage() {
  const supabase = await createClient();
  const viewer = await getViewer(supabase);

  if (!viewer) redirect("/login");

  const loaded = await loadShopSettings(supabase, viewer.id);
  if (!loaded) redirect("/onboarding");

  // The staff screen and the counter QR are their own destinations in the top
  // navigation now, so this page is only the card itself - the same card form
  // onboarding creates a shop with.
  return (
    <main className="min-h-dvh px-5 py-6 md:px-8 max-w-[980px] mx-auto space-y-6">
      <AppSubHeader titleEn="Card" titleAr="الكارت" />
      <CardDesignForm
        variant="edit"
        previewQrSvg={loaded.previewQrSvg}
        shop={loaded.shop}
      />
    </main>
  );
}
