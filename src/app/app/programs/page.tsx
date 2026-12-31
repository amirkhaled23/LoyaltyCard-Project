import { redirect } from "next/navigation";
import { createClient, getViewer } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { CardDesignForm } from "@/components/CardDesignForm";
import { loadShopSettings } from "@/lib/shop-settings";
import { parseHappyHour, parseSpinWheel, parseVipTiers } from "@/lib/shop-extras";
import { parseMode } from "@/lib/loyalty";
import { HappyHourCard } from "./HappyHourCard";
import { VipTiersCard } from "./VipTiersCard";
import { SpinWheelCard } from "./SpinWheelCard";

export const dynamic = "force-dynamic";

export default async function ProgramsPage() {
  const supabase = await createClient();
  const viewer = await getViewer();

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
      <HappyHourCard
        shop={{
          id: loaded.shop.id,
          name: loaded.shop.name,
          slug: loaded.shop.slug,
          brand_color: loaded.shop.brand_color,
          logo_url: loaded.shop.logo_url,
          reward_target: loaded.shop.reward_target,
          reward_label: loaded.shop.reward_label,
        }}
        initialHappyHour={parseHappyHour(loaded.shop.card_messages)}
        unit={parseMode(loaded.shop.loyalty_mode) === "points" ? "points" : "stamps"}
      />
      <VipTiersCard
        shop={{
          id: loaded.shop.id,
          name: loaded.shop.name,
          slug: loaded.shop.slug,
          brand_color: loaded.shop.brand_color,
          logo_url: loaded.shop.logo_url,
          reward_target: loaded.shop.reward_target,
          reward_label: loaded.shop.reward_label,
        }}
        initialVip={parseVipTiers(
          loaded.shop.card_messages,
          parseMode(loaded.shop.loyalty_mode) === "points" ? "points" : "stamps"
        )}
        unit={parseMode(loaded.shop.loyalty_mode) === "points" ? "points" : "stamps"}
      />
      <SpinWheelCard
        shop={{
          id: loaded.shop.id,
          name: loaded.shop.name,
          slug: loaded.shop.slug,
          brand_color: loaded.shop.brand_color,
          logo_url: loaded.shop.logo_url,
          reward_target: loaded.shop.reward_target,
          reward_label: loaded.shop.reward_label,
        }}
        initialSpinWheel={parseSpinWheel(
          loaded.shop.card_messages,
          parseMode(loaded.shop.loyalty_mode) === "points" ? "points" : "stamps"
        )}
        unit={parseMode(loaded.shop.loyalty_mode) === "points" ? "points" : "stamps"}
      />
    </main>
  );
}
