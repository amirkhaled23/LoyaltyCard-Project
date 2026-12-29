"use client";

import { logoRadius, parseLogoShape, type LogoShape } from "@/lib/logo-shape";
import { cropStyle, FULL_STRIP, type StripCrop } from "@/lib/wallet-card";
import { hexWithAlpha, textOnBrand } from "@/lib/color";
import { GiftIcon, StampGrid } from "@/components/StampGrid";
import { RewardIcon } from "@/lib/reward-icons";
import { cardLine, cardMessageState } from "@/lib/card-messages";
import type { Language } from "@/lib/i18n";
import { clampStamps } from "@/lib/stamps";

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

/** One rung of the shop's reward ladder. `at` is a stamp count. */
export interface RewardTier {
  at: number;
  label: string;
}

/**
 * A figure inside an Arabic label ("خصم 25%", "كيس بن 250 جم") gets its own
 * left-to-right run, otherwise the percent lands on the wrong side of the
 * number once the line is laid out right to left.
 */
function withFigureRuns(text: string) {
  return text
    .split(/(\d+(?:[.,]\d+)?\s*%?)/g)
    .filter((part) => part.length > 0)
    .map((part, index) =>
      /^\d/.test(part) ? (
        <span key={index} dir="ltr" style={{ unicodeBidi: "isolate" }}>
          {part}
        </span>
      ) : (
        <span key={index}>{part}</span>
      )
    );
}

const copy = {
  en: {
    welcome: (name: string) => `Welcome, ${name}`,
    memberSince: (when: string) => `Member since ${when}`,
    progress: "Your progress",
    stampsToGo: "stamps to go",
    stampToGo: "stamp to go",
    rewardFor: "for",
    rewardReady: "Your reward is ready!",
    rewards: "Rewards",
    stampsUnit: (n: number) => (n === 1 ? "stamp" : "stamps"),
    pointsUnit: (n: number) => (n === 1 ? "point" : "points"),
    showCode: "Show this code to staff",
    switchTo: "عربي",
    switchLabel: "Switch to Arabic",
  },
  ar: {
    welcome: (name: string) => `أهلاً يا ${name}`,
    memberSince: (when: string) => `معانا من ${when}`,
    progress: "تقدمك",
    stampsToGo: "أختام باقية",
    stampToGo: "ختم باقي",
    rewardFor: "على",
    rewardReady: "مبروك، مكافأتك جاهزة",
    rewards: "المكافآت",
    // Only the unit word: the rung prints the count itself, so a full
    // "4 أختام" here would show the number twice.
    stampsUnit: (n: number) => {
      if (n === 1) return "ختم";
      if (n === 2) return "ختمين";
      if (n >= 3 && n <= 10) return "أختام";
      return "ختم";
    },
    pointsUnit: (n: number) => {
      if (n === 1) return "نقطة";
      if (n === 2) return "نقطتين";
      if (n >= 3 && n <= 10) return "نقاط";
      return "نقطة";
    },
    showCode: "ورّي الكود للموظف",
    switchTo: "EN",
    switchLabel: "Switch to English",
  },
};

export interface CustomerCardProps {
  lang: Language;
  shopName: string;
  logoUrl: string | null;
  /** The outline the owner chose for their logo. */
  logoShape?: LogoShape | string | null;
  brandColor: string;
  memberName: string;
  memberSince: string;
  stamps: number;
  /** Which card this member joined. Absent means a stamp card. */
  program?: "stamps" | "points";
  /** Points on a points card. Ignored on a stamp card. */
  points?: number;
  rewardTarget: number;
  rewardLabel: string;
  qrSvg?: string | null;
  memberCode?: string;
  shopAddress?: string;
  shopHours?: string;
  /** Rungs of the reward ladder. Fewer than two means no ladder at all. */
  rewardTiers?: RewardTier[];
  /** The shape drawn in every stamp circle; the library's neutral one when unset. */
  stampShape?: string;
  /** The shop's own picture, and the part of it the card shows. */
  stripUrl?: string | null;
  stripCrop?: StripCrop;
  /** Lines the shop wrote for itself, if any. */
  qrPulse?: boolean;
  flourish?: boolean;
  onToggleLang?: () => void;
}

/**
 * The customer card itself. The live card and the owner's setup preview both
 * render this component, so what an owner sees is what a customer gets.
 *
 * Layout, top to bottom: the shop's own bar (logo, name, language), the member,
 * the progress block, the reward ladder when the shop has one, the shop's
 * address, then the white QR panel with the member's serial as the heaviest
 * block at the bottom.
 */
export function CustomerCard({
  lang,
  shopName,
  logoUrl,
  logoShape,
  brandColor,
  memberName,
  memberSince,
  stamps,
  program = "stamps",
  points = 0,
  rewardTarget,
  rewardLabel,
  qrSvg,
  memberCode,
  shopAddress,
  shopHours,
  rewardTiers,
  stampShape,
  stripUrl,
  stripCrop = FULL_STRIP,
  qrPulse = false,
  flourish = false,
  onToggleLang,
}: CustomerCardProps) {
  const t = copy[lang];
  const brand = brandColor || "#A8532A";
  const on = textOnBrand(brand);
  const hairline = hexWithAlpha(on, 0.16);
  // A card never shows a count past its own target, whatever the row says.
  const isPoints = program === "points";
  const shown = isPoints
    ? Math.min(Math.max(0, Math.round(points)), rewardTarget)
    : clampStamps(stamps, rewardTarget);
  const unit: "stamps" | "points" = isPoints ? "points" : "stamps";
  const remaining = Math.max(0, rewardTarget - shown);
  const rewardReady = shown >= rewardTarget;

  const tiers = (rewardTiers || [])
    .filter((tier) => Number.isFinite(tier.at) && tier.at > 0)
    .slice()
    .sort((a, b) => a.at - b.at);
  // One rung is a ladder too; a row with no count is the only thing ignored.
  const ladder = tiers;
  const nextTier = ladder.find((tier) => tier.at > shown);

  // The hero line is the shop's reward name, except when the card is full: then
  // it must name the reward the balance actually buys, which is the top rung of
  // the ladder. Otherwise the card and the ladder tell the customer two
  // different rewards at the counter.
  const topRung = ladder.length > 0 ? ladder[ladder.length - 1] : null;
  const rewardName =
    shown >= rewardTarget && topRung && topRung.label
      ? topRung.label
      : rewardLabel;

  return (
    <section
      dir={lang === "ar" ? "rtl" : "ltr"}
      style={{
        position: "relative",
        background: brand,
        color: on,
        borderRadius: 26,
        overflow: "hidden",
        boxShadow:
          "0 12px 32px rgba(28,25,23,.18), inset 0 1px 0 rgba(255,255,255,.12)",
      }}
    >
      {/* The shop's own bar: logo, name, language. Nothing of ours up here. */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "15px 16px 0",
        }}
      >
        {/* The shop's mark, sized to be the first thing you see on the card.
            The name beside it keeps its own size and truncates instead, so a
            long name never squeezes the logo or wraps under it. */}
        <div
          className="flex items-center justify-center shrink-0 overflow-hidden"
          style={{
            width: 48,
            height: 48,
            borderRadius: logoRadius(parseLogoShape(logoShape), 48),
            background: hexWithAlpha(on, 0.16),
            border: `1px solid ${hexWithAlpha(on, 0.1)}`,
          }}
        >
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={shopName}
              className="object-contain"
              style={{ width: 32, height: 32 }}
            />
          ) : (
            <span style={{ fontSize: 21, fontWeight: 700, lineHeight: 1 }}>
              {shopName.trim().slice(0, 1)}
            </span>
          )}
        </div>
        <span
          className="truncate flex-1"
          style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.2 }}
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
              height: 30,
              padding: "0 11px",
              borderRadius: 999,
              border: `1px solid ${hexWithAlpha(on, 0.3)}`,
              color: on,
              background: "transparent",
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            {t.switchTo}
          </button>
        )}
      </div>

      {/* The shop's picture, in the same band Apple puts it: full width, the
          card's own 375 x 144 shape, showing the part the owner picked. The
          same crop value draws it here, in the dashboard preview and in the
          wallet preview, so the three cannot disagree. */}
      {stripUrl ? (
        <div
          style={{
            position: "relative",
            width: "100%",
            aspectRatio: "375 / 144",
            marginTop: 14,
            overflow: "hidden",
            background: brand,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={stripUrl}
            alt=""
            style={{ width: "100%", height: "100%", display: "block", ...cropStyle(stripCrop ?? FULL_STRIP) }}
          />
        </div>
      ) : null}

      {/* The member. */}
      <div style={{ padding: "18px 16px 0" }}>
        <h1
          className="clamp-2"
          style={{
            fontSize: 23,
            fontWeight: 700,
            lineHeight: 1.25,
            letterSpacing: "-0.01em",
          }}
        >
          {t.welcome(memberName)}
        </h1>
        <p style={{ fontSize: 11.5, fontWeight: 500, marginTop: 3, opacity: 0.62 }}>
          {t.memberSince(memberSince)}
        </p>
      </div>

      {/* Progress. */}
      <div style={{ margin: "15px 16px 0", paddingTop: 13, borderTop: `1px solid ${hairline}` }}>
        <div className="flex items-center justify-between" style={{ gap: 8 }}>
          <p
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              letterSpacing: "0.11em",
              textTransform: "uppercase",
              opacity: 0.6,
            }}
          >
            {t.progress}
          </p>
          <span
            dir="ltr"
            className="tabular-nums shrink-0 inline-flex items-center justify-center"
            style={{
              height: 24,
              padding: "0 10px",
              borderRadius: 999,
              background: hexWithAlpha(on, 0.16),
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            {shown} / {rewardTarget}
          </span>
        </div>

        <div style={{ marginTop: 8 }}>
          {/* The reward is the hero of the card: what the customer is working
              towards, in the shop's own words, allowed to wrap to two lines
              rather than shrink. The progress sits quietly under it, and the
              count stays visible in the pill above. */}
          <p
            className={rewardReady && flourish ? "reward-glow" : undefined}
            style={{
              fontSize: 24,
              fontWeight: 700,
              lineHeight: 1.3,
              letterSpacing: "-0.01em",
              textWrap: "pretty",
            }}
          >
            <span dir="auto" style={{ unicodeBidi: "isolate" }}>
              {rewardName}
            </span>
          </p>

          <p
            style={{
              marginTop: 4,
              fontSize: 14.5,
              fontWeight: 600,
              opacity: 0.85,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            {rewardReady && <GiftIcon size={16} color={on} filled />}
            <span dir="auto" style={{ unicodeBidi: "isolate" }}>
              {cardLine(cardMessageState(shown, rewardTarget), remaining, unit, lang)}
            </span>
          </p>

        </div>

        <div style={{ marginTop: 13 }}>
          {isPoints ? (
            // A points card has no cells to tick: the bar carries the same
            // idea, and the numbers above carry the exact count.
            <div
              style={{
                height: 12,
                borderRadius: 999,
                background: hexWithAlpha(on, 0.18),
                overflow: "hidden",
              }}
              role="progressbar"
              aria-valuenow={shown}
              aria-valuemin={0}
              aria-valuemax={rewardTarget}
            >
              <div
                style={{
                  height: "100%",
                  width: `${Math.min(
                    100,
                    (shown / Math.max(1, rewardTarget)) * 100
                  )}%`,
                  borderRadius: 999,
                  background: on,
                }}
              />
            </div>
          ) : (
            <StampGrid
              stamps={shown}
              target={rewardTarget}
              brandColor={brand}
              size="card"
              textOn={on}
              shape={stampShape}
            />
          )}
        </div>
      </div>

      {/* The reward ladder: only when the shop defined two or more rewards. */}
      {ladder.length > 0 && (
        <div
          style={{
            margin: "15px 16px 0",
            paddingTop: 13,
            borderTop: `1px solid ${hairline}`,
          }}
        >
          <p
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              letterSpacing: "0.11em",
              textTransform: "uppercase",
              opacity: 0.6,
            }}
          >
            {t.rewards}
          </p>
          <div style={{ marginTop: 7, display: "grid", gap: 1 }}>
            {ladder.map((tier) => {
              const reached = shown >= tier.at;
              const isNext = nextTier?.at === tier.at;
              return (
                <div
                  key={`${tier.at}-${tier.label}`}
                  className="flex items-center"
                  style={{
                    gap: 9,
                    padding: "6px 8px",
                    borderRadius: 10,
                    background: isNext ? hexWithAlpha(on, 0.12) : "transparent",
                    opacity: reached || isNext ? 1 : 0.6,
                  }}
                >
                  <span
                    className="shrink-0 inline-flex items-center justify-center"
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 999,
                      background: reached ? on : "transparent",
                      border: reached ? "none" : `1.5px solid ${hexWithAlpha(on, 0.55)}`,
                    }}
                  >
                    {reached ? (
                      <svg
                        width="9"
                        height="9"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke={brand}
                        strokeWidth="3.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m4 12.5 5.2 5.2L20 7" />
                      </svg>
                    ) : (
                      <RewardIcon id={stampShape} size={9} color={on} strokeWidth={2.2} />
                    )}
                  </span>
                  <span
                    className="flex-1 clamp-1"
                    style={{ fontSize: 12.5, fontWeight: reached || isNext ? 600 : 500 }}
                  >
                    <span dir="auto" style={{ unicodeBidi: "isolate" }}>
                      {tier.label.trim() ? withFigureRuns(tier.label.trim()) : ""}
                    </span>
                  </span>
                  <span
                    dir={lang === "ar" ? "rtl" : "ltr"}
                    className="tabular-nums shrink-0"
                    style={{ fontSize: 11.5, fontWeight: 600, opacity: 0.68 }}
                  >
                    {tier.at} {isPoints ? t.pointsUnit(tier.at) : t.stampsUnit(tier.at)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {(shopAddress || shopHours) && (
        <div
          style={{
            margin: "15px 16px 0",
            paddingTop: 11,
            borderTop: `1px solid ${hairline}`,
          }}
        >
          {shopAddress && (
            <p style={{ fontSize: 11.5, fontWeight: 400, opacity: 0.7 }}>
              {shopAddress}
            </p>
          )}
          {shopHours && (
            <p style={{ fontSize: 11.5, fontWeight: 400, opacity: 0.7 }}>
              {shopHours}
            </p>
          )}
        </div>
      )}

      {/* The QR panel: the heaviest single block on the card. */}
      <div style={{ padding: "15px 14px 14px" }}>
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: 18,
            padding: "14px 12px 12px",
            textAlign: "center",
            boxShadow: "0 6px 18px rgba(28,25,23,.16)",
          }}
        >
          <div
            className={qrPulse ? "qr-pulse" : undefined}
            style={{
              width: 200,
              maxWidth: "100%",
              aspectRatio: "1 / 1",
              margin: "0 auto",
              borderRadius: 8,
            }}
          >
            {qrSvg ? (
              <div
                className="w-full h-full [&>svg]:w-full [&>svg]:h-full"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <svg
                  width="150"
                  height="150"
                  viewBox="0 0 24 24"
                  fill="#1C1917"
                  aria-hidden="true"
                >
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
                marginTop: 9,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: "#57534E",
              }}
            >
              {memberCode}
            </p>
          )}
          <p
            style={{
              marginTop: 2,
              fontSize: 10.5,
              fontWeight: 600,
              color: "#A8A29E",
            }}
          >
            {t.showCode}
          </p>
        </div>
      </div>
    </section>
  );
}
