import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { CardDesignForm } from "@/components/CardDesignForm";
import { loadShopSettings } from "@/lib/shop-settings";
import { parseHappyHour, parseSpinWheel, parseVipTiers } from "@/lib/shop-extras";
import { parseMode } from "@/lib/loyalty";
import { ProgramsHub } from "./ProgramsHub";

export const dynamic = "force-dynamic";

export default async function ProgramsPage({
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
  const initialTab = sp?.tab === "boosts" ? "boosts" : "design";
  const unit: "stamps" | "points" =
    parseMode(loaded.shop.loyalty_mode) === "points" ? "points" : "stamps";

  return (
    <main className="min-h-dvh px-5 py-6 md:px-8 max-w-[980px] mx-auto space-y-5">
      <AppSubHeader titleEn="Card & Rewards" titleAr="الكارت والمكافآت" />
      <ProgramsHub
        initialTab={initialTab}
        shop={{
          id: loaded.shop.id,
          name: loaded.shop.name,
          slug: loaded.shop.slug,
          brand_color: loaded.shop.brand_color,
          logo_url: loaded.shop.logo_url,
          reward_target: loaded.shop.reward_target,
          reward_label: loaded.shop.reward_label,
        }}
        unit={unit}
        happyHour={parseHappyHour(loaded.shop.card_messages)}
        vip={parseVipTiers(loaded.shop.card_messages, unit)}
        spinWheel={parseSpinWheel(loaded.shop.card_messages, unit)}
        designNode={
          <CardDesignForm
            variant="edit"
            previewQrSvg={loaded.previewQrSvg}
            shop={loaded.shop}
          />
        }
      />
    </main>
  );
}
