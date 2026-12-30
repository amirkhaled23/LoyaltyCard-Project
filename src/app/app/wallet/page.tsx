import { redirect } from "next/navigation";
import { createAdminClient, createClient, getViewer } from "@/lib/supabase/server";
import { AppSubHeader } from "@/components/AppSubHeader";
import { loadShopSettings } from "@/lib/shop-settings";
import { getViewerShop } from "@/lib/viewer-shop";
import { qrSvgFor } from "@/lib/qr-svg";
import { getSiteUrl } from "@/lib/env";
import {
  cardRewardLabel,
  memberBalance,
  parseMode,
  parsePointsTarget,
} from "@/lib/loyalty";
import { previewCount, walletDesign } from "@/lib/wallet-card";
import { isPassletConfigured, sharedTemplateId } from "@/lib/passlet";
import { isGoogleWalletEnabled } from "@/lib/google-wallet";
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
  const viewer = await getViewer();
  if (!viewer) redirect("/login");

  // The shop id is already in this request's cache from the layout, so the
  // settings read and the sample-member read can go out together.
  const shopRow = await getViewerShop(viewer.id);
  if (!shopRow) redirect("/onboarding");

  const admin = createAdminClient();
  const [loaded, { data: sample }] = await Promise.all([
    loadShopSettings(supabase, viewer.id),
    admin
      .from("members")
      .select("card_token, name, stamps, points")
      .eq("shop_id", shopRow.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (!loaded) redirect("/onboarding");
  const shop = loaded.shop;

  const design = walletDesign({
    brand_color: shop.brand_color,
    wallet_bg_color: shop.wallet_bg_color,
    wallet_fg_color: shop.wallet_fg_color,
    wallet_label_color: shop.wallet_label_color,
    wallet_strip_url: shop.wallet_strip_url,
    strip_focus_x: shop.strip_focus_x,
    strip_focus_y: shop.strip_focus_y,
    strip_zoom: shop.strip_zoom,
  });
  const defaults = walletDesign({ brand_color: shop.brand_color });

  const mode = parseMode(shop.loyalty_mode) === "points" ? "points" : "stamps";
  const target =
    mode === "points"
      ? parsePointsTarget(shop.points_target)
      : Math.max(2, Number(shop.reward_target) || 8);

  // A real member's card token and balance, so the preview matches their live
  // card. A shop with no members yet shows a clearly labelled example instead.
  const sampleRow = sample as {
    card_token?: string;
    name?: string;
    stamps?: number | null;
    points?: number | null;
  } | null;
  const isSample = !sampleRow;
  const count = sampleRow
    ? mode === "points"
      ? memberBalance(sampleRow, "points")
      : Math.min(target, memberBalance(sampleRow, "stamps"))
    : previewCount(mode, target);
  const rewardLabel =
    cardRewardLabel({
      rewardLabel: shop.reward_label,
      rewardTiers: shop.reward_tiers,
      count,
      target,
    }) || shop.reward_label;
  const token = String(sampleRow?.card_token || "");
  const memberName = String(sampleRow?.name || "Ahmed");
  const qrValue = token
    ? `${getSiteUrl()}/c/${token}`
    : `${getSiteUrl()}/j/${shop.slug}`;

  // The shop row is already loaded, so readiness costs no query: the shop's own
  // Passlet template, else the shared one.
  const passletReady =
    isPassletConfigured() &&
    Boolean(
      String(
        (shop as { passlet_template_id?: string | null }).passlet_template_id ?? ""
      ).trim() || sharedTemplateId()
    );
  const googleReady = isGoogleWalletEnabled();

  let qrSvg: string | null = null;
  try {
    qrSvg = qrSvgFor(qrValue);
  } catch (err) {
    // The preview still has to open without its QR.
    console.error("[wallet card] preview QR failed:", err);
  }

  return (
    <main className="min-h-dvh bg-[#F4EFE8] px-5 py-6 md:px-8 md:py-10 max-w-[1040px] mx-auto space-y-6">
      <AppSubHeader titleEn="Wallet card" titleAr="كارت المحفظة" />

      <WalletDesignForm
        shop={{
          name: shop.name,
          slug: shop.slug,
          logoUrl: shop.logo_url,
          rewardLabel,
          brandColor: shop.brand_color,
          mode,
        }}
        initial={{ ...design, walletLogoUrl: shop.wallet_logo_url }}
        defaults={defaults}
        preview={{
          count,
          target,
          code: token || shop.slug,
          qrSvg,
          memberName,
          isSample,
        }}
        walletTest={{
          appleHref:
            token && passletReady
              ? `/api/wallet/${encodeURIComponent(token)}?platform=apple`
              : null,
          googleHref:
            token && googleReady
              ? `/api/wallet/google/${encodeURIComponent(token)}`
              : null,
          cardHref: token ? `/c/${encodeURIComponent(token)}` : null,
          joinHref: `/j/${encodeURIComponent(shop.slug)}`,
        }}
      />
    </main>
  );
}
