import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { isWalletConfigured, getMissingEnvVars, getSiteUrl } from "@/lib/env";
import { SetupScreen } from "@/components/SetupScreen";
import { getShopSubscription } from "@/lib/billing";
import { logoRadius, parseLogoShape } from "@/lib/logo-shape";
import {
  CARD_LANG_COOKIE,
  LanguageProvider,
  LanguageToggle,
  type Language,
} from "@/lib/i18n";
import { JoinForm } from "./JoinForm";
import {
  cardRewardLabel,
  parseMode,
  parseEgpPerPoint,
  parsePointsTarget,
} from "@/lib/loyalty";
import { textOnBrand } from "@/lib/color";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const base = getSiteUrl();
  const cookieStore = await cookies();
  const lang: Language =
    cookieStore.get(CARD_LANG_COOKIE)?.value === "ar" ? "ar" : "en";

  // Each shop gets its own manifest and home-screen icon, so adding the card to
  // the home screen opens that shop's join page, not the owner dashboard.
  return {
    title: lang === "ar" ? "خد كارتك — سيل" : "Get your card — Seal",
    manifest: `${base}/j/${slug}/manifest.webmanifest`,
    icons: {
      apple: `${base}/api/shop-icon/${slug}/180`,
    },
  };
}

const copy = {
  en: {
    heading: "Get your card",
    subtitle: "Type your name and mobile number, and the card opens right away.",
    expired:
      "New sign-ups are paused right now. If you already have a card, the staff can open it for you at the counter.",
  },
  ar: {
    heading: "خد كارتك",
    subtitle: "اكتب اسمك ورقم موبايلك، والكارت هيفتح على طول.",
    expired:
      "تسجيل الأعضاء الجدد متوقف مؤقتًا. لو عندك كارت بالفعل، اطلب من الموظف يفتحهولك من الكاشير.",
  },
} as const;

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
  const lang: Language =
    cookieStore.get(CARD_LANG_COOKIE)?.value === "ar" ? "ar" : "en";
  const t = copy[lang];

  const admin = createAdminClient();
  // Single round trip for the full shop row.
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

  const rewardPromise =
    mode === "points"
      ? lang === "ar"
        ? `نقطة كل ${egpPerPoint} جنيه · ${pointsTarget} نقطة = ${displayReward}`
        : `1 pt per ${egpPerPoint} EGP · ${pointsTarget} pts = ${displayReward}`
      : mode === "stamps"
        ? lang === "ar"
          ? `اجمع ${shop.reward_target} أختام = ${displayReward}`
          : `Collect ${shop.reward_target} stamps = ${displayReward}`
        : null;

  return (
    <LanguageProvider initialLang={lang} cookieName={CARD_LANG_COOKIE}>
      <main
        dir={lang === "ar" ? "rtl" : "ltr"}
        className="min-h-dvh flex items-center justify-center p-5 md:p-8 bg-[#FBF8F4]"
      >
        <div className="w-full max-w-[400px]">
          <div className="flex justify-end mb-3">
            <LanguageToggle />
          </div>
          <div className="w-full bg-white rounded-[18px] overflow-hidden border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,.06),0_8px_24px_rgba(28,25,23,.06)]">
            <div className="h-1.5 w-full" style={{ backgroundColor: brandColor }} aria-hidden="true" />
            <div className="p-6">
              <div className="mb-4 flex items-center gap-3">
                {shop.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={shop.logo_url}
                    alt={shop.name}
                    width={56}
                    height={56}
                    className="object-contain border border-[#EAE4DC] shrink-0"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: logoRadius(logoShape, 56),
                    }}
                  />
                ) : (
                  <div
                    className="flex items-center justify-center font-display font-bold shrink-0"
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: logoRadius(logoShape, 56),
                      backgroundColor: brandColor,
                      color: onBrand,
                      fontSize: 24,
                    }}
                    aria-hidden="true"
                  >
                    {shop.name.trim().slice(0, 1)}
                  </div>
                )}
                <span className="block text-[16px] font-semibold text-[#1C1917] truncate">
                  {shop.name}
                </span>
              </div>

              <h1 className="font-display text-[22px] font-semibold text-[#1C1917] mb-1">
                {t.heading}
              </h1>
              <p className="text-[15px] text-[#57534E] mb-4">{t.subtitle}</p>

              {rewardPromise && (
                <div className="mb-5 rounded-[12px] bg-[#FBF8F4] border border-[#EAE4DC] px-3.5 py-2.5 flex items-center gap-2 text-[13.5px] font-semibold text-[#1C1917]">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: brandColor }}
                    aria-hidden="true"
                  />
                  <span dir="auto">{rewardPromise}</span>
                </div>
              )}

              {isExpired && (
                <p className="mb-4 rounded-[12px] bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-[13px] font-medium text-amber-900">
                  {t.expired}
                </p>
              )}

              {refToken && (
                <p className="mb-4 rounded-[12px] bg-[#1F7A4D]/8 border border-[#1F7A4D]/25 px-3.5 py-2 text-[13px] font-semibold text-[#1F7A4D]">
                  {lang === "ar"
                    ? "تمت دعوتك عن طريق صاحبك — سجّل عشان ياخد هديته!"
                    : "Invited by a friend — join to send them a bonus!"}
                </p>
              )}

              <JoinForm
                slug={shop.slug}
                brandColor={brandColor}
                walletEnabled={walletEnabled}
                mode={mode}
                egpPerPoint={egpPerPoint}
                pointsTarget={pointsTarget}
                stampsTarget={shop.reward_target}
                rewardLabel={displayReward}
                referralToken={refToken}
              />
            </div>
          </div>
        </div>
      </main>
    </LanguageProvider>
  );
}
