"use client";

import { useEffect, useRef, useState } from "react";
import { logoRadius, parseLogoShape, type LogoShape } from "@/lib/logo-shape";
import { hexWithAlpha, textOnBrand } from "@/lib/color";
import { GiftIcon, StampGrid } from "@/components/StampGrid";
import { RewardIcon } from "@/lib/reward-icons";
import { cardLine, cardMessageState } from "@/lib/card-messages";
import type { Language } from "@/lib/i18n";
import type { VipTierStatus } from "@/lib/shop-extras";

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
    copied: "Copied ✓",
    copyCodeLabel: "Copy member code",
    giftReady: "Ready",
    giftTaken: "Taken",
    switchTo: "عربي",
    switchLabel: "Switch to Arabic",
    directions: "Directions",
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
    copied: "تم النسخ ✓",
    copyCodeLabel: "نسخ كود العضو",
    giftReady: "جاهزة",
    giftTaken: "اتسلّمت",
    switchTo: "EN",
    switchLabel: "Switch to English",
    directions: "الاتجاهات",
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
  /** Gifts along the way this member already took in the current cycle. */
  giftsTaken?: number[];
  /** The shape drawn in every stamp circle; the library's neutral one when unset. */
  stampShape?: string;
  /** Lines the shop wrote for itself, if any. */
  qrPulse?: boolean;
  flourish?: boolean;
  /** Optional automatic VIP tier badge + color transformation. */
  vipStatus?: VipTierStatus | null;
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
  giftsTaken = [],
  qrPulse = false,
  flourish = false,
  vipStatus = null,
  onToggleLang,
}: CustomerCardProps) {
  const t = copy[lang];
  const [codeCopied, setCodeCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);
  const handleCopyCode = async () => {
    if (!memberCode) return;
    try {
      await navigator.clipboard?.writeText(memberCode);
    } catch {
      // Clipboard API may be unavailable or denied; still show visual confirmation gracefully.
    }
    setCodeCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCodeCopied(false), 1800);
  };
  const brand = vipStatus?.colors?.bg ?? (brandColor || "#A8532A");
  const on = vipStatus?.colors?.fg ?? textOnBrand(brand);
  const hairline = hexWithAlpha(on, 0.16);
  // The card tells the member what they actually hold. It used to clamp the
  // count to the target, so a card with 18 stamps of 8 read "8 / 8" and the two
  // rewards already earned disappeared. The bar and the stamp grid still stop
  // at a full card, because that is all the shape can draw.
  const isPoints = program === "points";
  const balance = isPoints
    ? Math.max(0, Math.round(Number(points) || 0))
    : Math.max(0, Math.round(Number(stamps) || 0));
  const shown = balance;
  const filled = Math.min(balance, rewardTarget);
  const unit: "stamps" | "points" = isPoints ? "points" : "stamps";

  const rewardReady = shown >= rewardTarget;

  const tiers = (rewardTiers || [])
    .filter((tier) => Number.isFinite(tier.at) && tier.at > 0)
    .slice()
    .sort((a, b) => a.at - b.at);
  // One rung is a ladder too; a row with no count is the only thing ignored.
  const ladder = tiers;
  // Only rungs the card itself counts up to: a rung past the target would name
  // a reward the "x / target" line never reaches.
  const nextTier = ladder.find(
    (tier) => tier.at > shown && tier.at <= rewardTarget
  );
  // Measured to the reward the title names. It used to be measured to the
  // shop's target while the ladder sold the same reward earlier, so a member
  // read "Free coffee - 350 more points" beside a Free coffee rung at 188.
  const remaining = Math.max(0, (nextTier ? nextTier.at : rewardTarget) - shown);

  // The hero line is the shop's reward name, except when the card is full: then
  // it must name the reward the balance actually buys, which is the top rung of
  // the ladder. Otherwise the card and the ladder tell the customer two
  // different rewards at the counter.
  const topRung = ladder.length > 0 ? ladder[ladder.length - 1] : null;
  const rewardName =
    shown >= rewardTarget && topRung && topRung.label
      ? topRung.label
      : nextTier && nextTier.label
        ? nextTier.label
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
            <span
              style={{
                fontSize: 16,
                fontWeight: 700,
                lineHeight: 1,
                letterSpacing: "0.02em",
                textTransform: "uppercase",
              }}
            >
              {(() => {
                const words = shopName
                  .replace(/[&.,/\\-]+/g, " ")
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean);
                if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
                return (words[0] || "S").slice(0, 2).toUpperCase();
              })()}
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
            className="inline-flex items-center justify-center shrink-0 cursor-pointer"
            style={{
              minHeight: 44,
              minWidth: 44,
              padding: "0 13px",
              borderRadius: 999,
              border: `1px solid ${hexWithAlpha(on, 0.4)}`,
              color: on,
              background: "transparent",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {t.switchTo}
          </button>
        )}
      </div>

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
        <p style={{ fontSize: 12, fontWeight: 500, marginTop: 3, opacity: 0.88 }}>
          {t.memberSince(memberSince)}
        </p>
        {vipStatus && vipStatus.level !== "bronze" && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11.5px] font-bold"
              style={{
                background: hexWithAlpha(vipStatus.colors?.label ?? on, 0.2),
                color: vipStatus.colors?.fg ?? on,
                border: `1px solid ${hexWithAlpha(vipStatus.colors?.label ?? on, 0.45)}`,
              }}
            >
              {lang === "ar" ? vipStatus.labelAr : vipStatus.labelEn}
            </span>
            {vipStatus.perk && (
              <span
                className="text-[11.5px] font-semibold"
                style={{ color: vipStatus.colors?.label ?? on, opacity: 0.95 }}
              >
                {vipStatus.perk}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Progress. */}
      <div style={{ margin: "15px 16px 0", paddingTop: 13, borderTop: `1px solid ${hairline}` }}>
        <div className="flex items-center justify-between" style={{ gap: 8 }}>
          <p
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.11em",
              textTransform: "uppercase",
              opacity: 0.88,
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
              background: on === "#FFFFFF" ? "rgba(0,0,0,0.26)" : "rgba(255,255,255,0.4)",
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
              opacity: 0.96,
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
              aria-label={t.progress}
              aria-valuenow={filled}
              aria-valuemin={0}
              aria-valuemax={rewardTarget}
            >
              <div
                style={{
                  height: "100%",
                  width: `${Math.min(
                    100,
                    (filled / Math.max(1, rewardTarget)) * 100
                  )}%`,
                  borderRadius: 999,
                  background: on,
                }}
              />
            </div>
          ) : (
            <StampGrid
              stamps={filled}
              target={rewardTarget}
              brandColor={brand}
              size="card"
              textOn={on}
              shape={stampShape}
              lang={lang}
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
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.11em",
              textTransform: "uppercase",
              opacity: 0.88,
            }}
          >
            {t.rewards}
          </p>
          <div style={{ marginTop: 7, display: "grid", gap: 1 }}>
            {ladder.map((tier) => {
              const reached = shown >= tier.at;
              const isNext = nextTier?.at === tier.at;
              // A rung below the target is a gift along the way: it is handed
              // over once per cycle and costs the member nothing. The rung on
              // the target is the cycle reward itself. The same rule for a
              // stamp card and a points card.
              const isGift = tier.at < rewardTarget;
              const taken = isGift && giftsTaken.includes(tier.at);
              const giftReady = isGift && reached && !taken;
              return (
                <div
                  key={`${tier.at}-${tier.label}`}
                  className="flex items-center"
                  style={{
                    gap: 9,
                    padding: "6px 8px",
                    borderRadius: 10,
                    background: isNext ? hexWithAlpha(on, 0.12) : "transparent",
                    opacity: taken ? 0.85 : reached || isNext ? 1 : 0.84,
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
                  {(giftReady || taken) && (
                    <span
                      className="shrink-0"
                      style={{
                        fontSize: 9.5,
                        fontWeight: 700,
                        letterSpacing: "0.04em",
                        padding: "2px 6px",
                        borderRadius: 999,
                        background: giftReady ? on : "transparent",
                        color: giftReady ? brand : on,
                        border: giftReady ? "none" : `1px solid ${hexWithAlpha(on, 0.4)}`,
                        opacity: giftReady ? 1 : 0.8,
                      }}
                    >
                      {giftReady ? t.giftReady : t.giftTaken}
                    </span>
                  )}
                  <span
                    dir={lang === "ar" ? "rtl" : "ltr"}
                    className="tabular-nums shrink-0"
                    style={{ fontSize: 11.5, fontWeight: 600, opacity: 0.88 }}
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
            // The setup screen promises the address comes with a way to get
            // there. The address is the destination; nothing is guessed from
            // it beyond that.
            <p
              style={{
                fontSize: 12,
                fontWeight: 400,
                opacity: 0.9,
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <span dir="auto">{shopAddress}</span>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                  shopAddress
                )}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  minHeight: 44,
                  padding: "0 13px",
                  borderRadius: 999,
                  border: `1px solid ${hexWithAlpha(on, 0.4)}`,
                  color: on,
                  fontSize: 12,
                  fontWeight: 600,
                  textDecoration: "none",
                  opacity: 1,
                  whiteSpace: "nowrap",
                }}
              >
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z" />
                  <circle cx="12" cy="10" r="2.6" />
                </svg>
                {t.directions}
              </a>
            </p>
          )}
          {shopHours && (
            <p style={{ fontSize: 12, fontWeight: 400, opacity: 0.88 }}>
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
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              aria-label={t.copyCodeLabel}
              className="inline-flex items-center justify-center gap-1.5 rounded-[10px] hover:bg-[#F7F3ED] transition-colors cursor-pointer"
              style={{
                marginTop: 6,
                minHeight: 44,
                padding: "0 12px",
                fontSize: 12.5,
                fontWeight: 700,
                letterSpacing: codeCopied ? "0.02em" : "0.14em",
                color: codeCopied ? "#1F7A4D" : "#57534E",
              }}
            >
              {codeCopied ? (
                <span>{t.copied}</span>
              ) : (
                <>
                  <span dir="ltr" className="tabular-nums">
                    {memberCode}
                  </span>
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                </>
              )}
            </button>
          )}
          <p
            style={{
              marginTop: 2,
              fontSize: 11.5,
              fontWeight: 600,
              color: "#57534E",
            }}
          >
            {t.showCode}
          </p>
        </div>
      </div>
    </section>
  );
}
