import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { isWalletConfigured, getMissingEnvVars, getSiteUrl } from "@/lib/env";
import { SetupScreen } from "@/components/SetupScreen";
import { getShopSubscription } from "@/lib/billing";
import { parseLogoShape } from "@/lib/logo-shape";
import {
  CARD_LANG_COOKIE,
  LANG_COOKIE,
  LanguageProvider,
  type Language,
} from "@/lib/i18n";
import {
  cardRewardLabel,
  parseMode,
  parseEgpPerPoint,
  parsePointsTarget,
} from "@/lib/loyalty";
import { textOnBrand } from "@/lib/color";
import { parseBirthdayConfig } from "@/lib/shop-extras";
import { JoinCardClient } from "./JoinCardClient";

export const dynamic = "force-dynamic";

function resolveJoinLang(cookieStore: Awaited<ReturnType<typeof cookies>>): Language {
  const cardPref = cookieStore.get(CARD_LANG_COOKIE)?.value;
  if (cardPref === "ar" || cardPref === "en") return cardPref;
  const sitePref = cookieStore.get(LANG_COOKIE)?.value;
  if (sitePref === "ar" || sitePref === "en") return sitePref;
  return "en";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const base = getSiteUrl();
  const cookieStore = await cookies();
  const lang = resolveJoinLang(cookieStore);

  return {
    title: lang === "ar" ? "خد كارتك — سيل" : "Get your card — Seal",
    manifest: `${base}/j/${slug}/manifest.webmanifest`,
    icons: {
      apple: `${base}/api/shop-icon/${slug}/180`,
    },
  };
}

export default async function JoinPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ref?: string }>;
}) {
  const missing = getMissingEnvVars();
  if (missing.length > 0) {
    return <SetupScreen missing={missing} />;
  }

  const { slug } = await params;
  const resolvedSearch = await searchParams;
  const refToken =
    typeof resolvedSearch?.ref === "string" &&
    /^[A-Za-z0-9_-]{6,64}$/.test(resolvedSearch.ref.trim())
      ? resolvedSearch.ref.trim()
      : undefined;
  const cookieStore = await cookies();
  const lang = resolveJoinLang(cookieStore);

  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!shop) {
    notFound();
  }

  const isExpired = getShopSubscription(shop).isExpired;
  const logoShape = parseLogoShape(shop.logo_shape);
  const walletEnabled = isWalletConfigured();
  const mode = parseMode(shop.loyalty_mode);
  const birthdayEnabled = parseBirthdayConfig(
    shop.card_messages,
    mode === "points" ? "points" : "stamps"
  ).enabled;
  const egpPerPoint = parseEgpPerPoint(shop.egp_per_point);
  const pointsTarget = parsePointsTarget(shop.points_target);
  const brandColor = shop.brand_color || "#A8532A";
  const onBrand = textOnBrand(brandColor);
  const target = mode === "points" ? pointsTarget : shop.reward_target;
  const displayReward =
    cardRewardLabel({
      rewardLabel: shop.reward_label,
      rewardTiers: shop.reward_tiers,
      count: target,
      target,
    }) || shop.reward_label;

  return (
    <LanguageProvider initialLang={lang} cookieName={CARD_LANG_COOKIE}>
      <JoinCardClient
        shop={{
          slug: shop.slug,
          name: shop.name,
          logo_url: shop.logo_url || null,
        }}
        brandColor={brandColor}
        onBrand={onBrand}
        logoShape={logoShape}
        walletEnabled={walletEnabled}
        mode={mode}
        egpPerPoint={egpPerPoint}
        pointsTarget={pointsTarget}
        stampsTarget={shop.reward_target}
        displayReward={displayReward}
        isExpired={isExpired}
        referralToken={refToken}
        birthdayEnabled={birthdayEnabled}
      />
    </LanguageProvider>
  );
}
