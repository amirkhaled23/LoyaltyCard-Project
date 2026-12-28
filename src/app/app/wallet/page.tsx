import { redirect } from "next/navigation";
import { createAdminClient, createClient, getViewer } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { loadShopSettings } from "@/lib/shop-settings";
import { qrSvgFor } from "@/lib/qr-svg";
import { getSiteUrl } from "@/lib/env";
import { parseMode, parsePointsTarget } from "@/lib/loyalty";
import { previewCount, walletDesign } from "@/lib/wallet-card";
import { WalletDesignForm } from "./WalletDesignForm";

export const dynamic = "force-dynamic";

/**
 * The wallet card designer: the colours and the strip of the Apple Wallet card,
 * beside a preview of the card itself.
 *
 * Everything else on that card already lives in Settings (name, logo, reward),
 * so this page reuses those rather than asking for them twice.
 */
export default async function WalletCardPage() {
  const supabase = await createClient();
  const viewer = await getViewer(supabase);
  if (!viewer) redirect("/login");

  const loaded = await loadShopSettings(supabase, viewer.id);
  if (!loaded) redirect("/onboarding");
  const shop = loaded.shop;

  // The four wallet columns are read on their own query: a database that has not
  // had the migration still opens this page, on the defaults.
  const { data: walletRow } = await supabase
    .from("shops")
    .select("wallet_bg_color, wallet_fg_color, wallet_label_color, wallet_strip_url")
    .eq("owner_id", viewer.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  // The framing columns come from their own query for the same reason: an
  // unmigrated database must still open this page with the colours it has.
  const { data: cropRow } = await supabase
    .from("shops")
    .select("strip_focus_x, strip_focus_y, strip_zoom")
    .eq("owner_id", viewer.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const design = walletDesign({
    brand_color: shop.brand_color,
    ...(walletRow || {}),
    ...(cropRow || {}),
  });
  const defaults = walletDesign({ brand_color: shop.brand_color });

  const mode = parseMode(shop.loyalty_mode) === "points" ? "points" : "stamps";
  const target =
    mode === "points"
      ? parsePointsTarget(shop.points_target)
      : Math.max(2, Number(shop.reward_target) || 8);
  const count = previewCount(mode, target);

  // A real member's card token, so the QR and the line under it are the real
  // thing rather than a placeholder. A shop with no members yet gets its join
  // link instead.
  const admin = createAdminClient();
  const { data: sample } = await admin
    .from("members")
    .select("card_token, name")
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const sampleRow = sample as { card_token?: string; name?: string } | null;
  const token = String(sampleRow?.card_token || "");
  const memberName = String(sampleRow?.name || "Ahmed");
  const qrValue = token
    ? `${getSiteUrl()}/c/${token}`
    : `${getSiteUrl()}/j/${shop.slug}`;

  let qrSvg: string | null = null;
  try {
    qrSvg = qrSvgFor(qrValue);
  } catch (err) {
    // The preview still has to open without its QR.
    console.error("[wallet card] preview QR failed:", err);
  }

  return (
    <main className="min-h-dvh bg-[#F1F3F5] px-5 py-6 md:px-8 md:py-10 max-w-[1040px] mx-auto space-y-6">
      <AppSubHeader titleEn="Wallet card" titleAr="كارت المحفظة" />

      <WalletDesignForm
        shop={{
          name: shop.name,
          slug: shop.slug,
          logoUrl: shop.logo_url,
          rewardLabel: shop.reward_label,
          brandColor: shop.brand_color,
          mode,
        }}
        initial={design}
        defaults={defaults}
        preview={{
          count,
          target,
          code: token || shop.slug,
          qrSvg,
          memberName,
        }}
      />
    </main>
  );
}
