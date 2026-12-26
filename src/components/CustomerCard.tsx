"use client";

import { brandDeep, hexWithAlpha, textOnBrand } from "@/lib/color";
import { GiftIcon, StampGrid } from "@/components/StampGrid";
import type { Language } from "@/lib/i18n";

export const MONTHS: Record<Language, string[]> = {
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
  ar: [
    "يناير",
    "فبراير",
    "مارس",
    "أبريل",
    "مايو",
    "يونيو",
    "يوليو",
    "أغسطس",
    "سبتمبر",
    "أكتوبر",
    "نوفمبر",
    "ديسمبر",
  ],
};

export function formatMemberSince(value: string | Date, lang: Language): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return `${MONTHS[lang][new Date().getMonth()]} ${new Date().getFullYear()}`;
  }
  return `${MONTHS[lang][date.getMonth()]} ${date.getFullYear()}`;
}

const copy = {
  en: {
    welcome: (name: string) => `Welcome, ${name}`,
    memberSince: (when: string) => `Member since ${when}`,
    remaining: (n: number, reward: string) =>
      n === 1 ? `1 stamp to go for ${reward}` : `${n} stamps to go for ${reward}`,
    rewardReady: "Your reward is ready!",
    rewardHint: "Tell the staff to redeem it",
    showCode: "Show this code to staff",
    switchTo: "عربي",
    switchLabel: "Switch to Arabic",
  },
  ar: {
    welcome: (name: string) => `أهلاً ${name}`,
    memberSince: (when: string) => `عضو من ${when}`,
    remaining: (n: number, reward: string) =>
      n === 1 ? `باقي ختم واحد على ${reward}` : `باقي ${n} أختام على ${reward}`,
    rewardReady: "مبروك! مكافأتك جاهزة",
    rewardHint: "قول للموظف يستخدمها",
    showCode: "ورّي الكود للموظف",
    switchTo: "EN",
    switchLabel: "Switch to English",
  },
};

export interface CustomerCardProps {
  lang: Language;
  shopName: string;
  logoUrl: string | null;
  brandColor: string;
  memberName: string;
  memberSince: string;
  stamps: number;
  rewardTarget: number;
  rewardLabel: string;
  qrSvg?: string | null;
  memberCode?: string;
  shopAddress?: string;
  shopHours?: string;
  qrPulse?: boolean;
  flourish?: boolean;
  onToggleLang?: () => void;
}

/**
 * The customer card itself. The live card and the owner's setup preview both
 * render this component, so what an owner sees is what a customer gets.
 */
export function CustomerCard({
  lang,
  shopName,
  logoUrl,
  brandColor,
  memberName,
  memberSince,
  stamps,
  rewardTarget,
  rewardLabel,
  qrSvg,
  memberCode,
  shopAddress,
  shopHours,
  qrPulse = false,
  flourish = false,
  onToggleLang,
}: CustomerCardProps) {
  const t = copy[lang];
  const brand = brandColor || "#A8532A";
  const deep = brandDeep(brand);
  const on = textOnBrand(brand);
  const remaining = Math.max(0, rewardTarget - stamps);
  const rewardReady = stamps >= rewardTarget;

  return (
    <section
      style={{
        background: `linear-gradient(165deg, ${brand} 0%, ${deep} 100%)`,
        color: on,
        borderRadius: 28,
        padding: 20,
        boxShadow:
          "0 10px 30px rgba(28,25,23,.16), inset 0 1px 0 rgba(255,255,255,.10)",
      }}
    >
      <div className="flex items-center gap-2.5" style={{ height: 40 }}>
        <div
          className="flex items-center justify-center shrink-0 overflow-hidden"
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: hexWithAlpha(on, 0.16),
          }}
        >
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={shopName}
              className="object-contain"
              style={{ width: 24, height: 24 }}
            />
          ) : (
            <span style={{ fontSize: 18, fontWeight: 700, lineHeight: 1 }}>
              {shopName.trim().slice(0, 1)}
            </span>
          )}
        </div>
        <span
          className="truncate flex-1"
          style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.2 }}
        >
          {shopName}
        </span>
        {onToggleLang && (
          <button
            type="button"
            onClick={onToggleLang}
            aria-label={t.switchLabel}
            className="inline-flex items-center justify-center shrink-0"
            style={{
              height: 32,
              padding: "0 10px",
              borderRadius: 999,
              border: `1px solid ${hexWithAlpha(on, 0.28)}`,
              color: on,
              background: "transparent",
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            {t.switchTo}
          </button>
        )}
      </div>

      <div style={{ marginTop: 18 }}>
        <h1
          className="clamp-2"
          style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.3 }}
        >
          {t.welcome(memberName)}
        </h1>
        <p style={{ fontSize: 12.5, marginTop: 4, opacity: 0.72 }}>
          {t.memberSince(memberSince)}
        </p>
      </div>

      <div style={{ marginTop: 22 }}>
        <StampGrid
          stamps={stamps}
          target={rewardTarget}
          brandColor={brand}
          size="card"
          textOn={on}
        />
      </div>

      {rewardReady ? (
        <div style={{ marginTop: 20 }}>
          <div
            className={`w-full flex items-center justify-center gap-2 ${
              flourish ? "reward-glow" : ""
            }`}
            style={{
              height: 48,
              borderRadius: 14,
              background: "#FFFFFF",
              color: brand,
              fontSize: 15,
              fontWeight: 700,
            }}
          >
            <GiftIcon size={18} color={brand} filled />
            {t.rewardReady}
          </div>
          <p style={{ marginTop: 6, fontSize: 12.5, opacity: 0.75 }}>
            {t.rewardHint}
          </p>
        </div>
      ) : (
        <div
          className="flex items-center justify-between gap-3"
          style={{ marginTop: 20 }}
        >
          <p style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.4 }}>
            {t.remaining(remaining, rewardLabel)}
          </p>
          <span
            dir="ltr"
            className="tabular-nums shrink-0 inline-flex items-center"
            style={{
              height: 26,
              padding: "0 10px",
              borderRadius: 999,
              background: hexWithAlpha(on, 0.14),
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            {stamps} / {rewardTarget}
          </span>
        </div>
      )}

      <div className="flex flex-col items-center" style={{ marginTop: 22 }}>
        <p style={{ fontSize: 12.5, fontWeight: 500, opacity: 0.72 }}>
          {t.showCode}
        </p>
        <div
          className={qrPulse ? "qr-pulse" : undefined}
          style={{
            marginTop: 8,
            width: 148,
            height: 148,
            borderRadius: 18,
            background: "#FFFFFF",
            padding: 12,
            boxShadow: "0 4px 14px rgba(28,25,23,.14)",
          }}
        >
          {qrSvg ? (
            <div
              className="w-full h-full [&>svg]:w-full [&>svg]:h-full"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <svg width="88" height="88" viewBox="0 0 24 24" fill="#1C1917" aria-hidden="true">
                <path d="M3 3h7v7H3V3Zm2 2v3h3V5H5Zm9-2h7v7h-7V3Zm2 2v3h3V5h-3ZM3 14h7v7H3v-7Zm2 2v3h3v-3H5Zm9-2h3v3h-3v-3Zm5 0h2v2h-2v-2Zm-5 5h2v2h-2v-2Zm3 0h4v2h-4v-2Z" />
              </svg>
            </div>
          )}
        </div>
        {memberCode && (
          <p
            dir="ltr"
            className="tabular-nums"
            style={{
              marginTop: 8,
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.08em",
              color: "rgba(28,25,23,.55)",
            }}
          >
            {memberCode}
          </p>
        )}
      </div>

      {(shopAddress || shopHours) && (
        <div
          style={{
            marginTop: 16,
            borderTop: `1px solid ${hexWithAlpha(on, 0.14)}`,
            paddingTop: 12,
          }}
        >
          {shopAddress && (
            <p style={{ fontSize: 12, fontWeight: 400, opacity: 0.7 }}>
              {shopAddress}
            </p>
          )}
          {shopHours && (
            <p style={{ fontSize: 12, fontWeight: 400, opacity: 0.7 }}>
              {shopHours}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
