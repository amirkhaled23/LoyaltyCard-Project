"use client";

import { useEffect } from "react";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { logoRadius, type LogoShape } from "@/lib/logo-shape";
import { JoinForm } from "./JoinForm";

const copy = {
  en: {
    heading: "Get your card",
    subtitle: "Type your name and mobile number, and the card opens right away.",
    expired:
      "New sign-ups are paused right now. If you already have a card, the staff can open it for you at the counter.",
    title: "Get your card — Seal",
  },
  ar: {
    heading: "خد كارتك",
    subtitle: "اكتب اسمك ورقم موبايلك، والكارت هيفتح على طول.",
    expired:
      "تسجيل الأعضاء الجدد متوقف مؤقتًا. لو عندك كارت بالفعل، اطلب من الموظف يفتحهولك من الكاشير.",
    title: "خد كارتك — سيل",
  },
} as const;

export function JoinCardClient({
  shop,
  brandColor,
  onBrand,
  logoShape,
  walletEnabled,
  mode,
  egpPerPoint,
  pointsTarget,
  stampsTarget,
  displayReward,
  isExpired,
  referralToken,
  birthdayEnabled = false,
}: {
  shop: {
    slug: string;
    name: string;
    logo_url: string | null;
  };
  brandColor: string;
  onBrand: string;
  logoShape: LogoShape;
  walletEnabled: boolean;
  mode: "stamps" | "points" | "both";
  egpPerPoint: number;
  pointsTarget: number;
  stampsTarget: number;
  displayReward: string;
  isExpired: boolean;
  referralToken?: string;
  birthdayEnabled?: boolean;
}) {
  const { lang } = useLanguage();
  const t = copy[lang];

  useEffect(() => {
    document.title = t.title;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang, t.title]);

  const rewardPromise =
    mode === "points"
      ? lang === "ar"
        ? (
            <>
              نقطة كل {egpPerPoint} جنيه · {pointsTarget} نقطة ={" "}
              <bdi dir="auto">{displayReward}</bdi>
            </>
          )
        : `1 pt per ${egpPerPoint} EGP · ${pointsTarget} pts = ${displayReward}`
      : mode === "stamps"
        ? lang === "ar"
          ? (
              <>
                اجمع {stampsTarget} أختام = <bdi dir="auto">{displayReward}</bdi>
              </>
            )
          : `Collect ${stampsTarget} stamps = ${displayReward}`
        : null;

  return (
    <main
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="min-h-dvh flex items-center justify-center p-5 md:p-8 bg-[#FBF8F4]"
    >
      <div className="w-full max-w-[400px]">
        <div className="flex justify-end mb-3">
          <LanguageToggle />
        </div>
        <div className="w-full bg-white rounded-[18px] overflow-hidden border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,.06),0_8px_24px_rgba(28,25,23,.06)]">
          <div
            className="h-1.5 w-full"
            style={{ backgroundColor: brandColor }}
            aria-hidden="true"
          />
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
                <bdi dir="auto">{shop.name}</bdi>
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
                <span>{rewardPromise}</span>
              </div>
            )}

            {isExpired && (
              <p className="mb-4 rounded-[12px] bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-[13px] font-medium text-amber-900">
                {t.expired}
              </p>
            )}

            <JoinForm
              slug={shop.slug}
              brandColor={brandColor}
              walletEnabled={walletEnabled}
              mode={mode}
              egpPerPoint={egpPerPoint}
              pointsTarget={pointsTarget}
              stampsTarget={stampsTarget}
              rewardLabel={displayReward}
              referralToken={referralToken}
              birthdayEnabled={birthdayEnabled}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
