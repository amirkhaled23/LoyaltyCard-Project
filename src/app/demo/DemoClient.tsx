"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { qrSvgFor } from "@/lib/qr-svg";
import { hexWithAlpha, textOnBrand } from "@/lib/color";
import { formatMemberSince } from "@/components/CustomerCard";
import { RewardIcon } from "@/lib/reward-icons";

const COLOR_CHIPS = [
  "#A8532A",
  "#1C1917",
  "#1F4E5F",
  "#1F7A4D",
  "#6B3A2E",
] as const;

/** One consistent monogram rule across Card, Wallet alert, and Bio link. */
function shopMonogram(name: string): string {
  const words = name
    .replace(/[&.,/\\-]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return (words[0] || "S").slice(0, 2).toUpperCase();
}

export function DemoClient({
  initial,
  initialLang = "en",
}: {
  initial: {
    name: string;
    color: string;
    reward: string;
    target: number;
  };
  initialLang?: "ar" | "en";
}) {
  const { lang: ctxLang, toggleLang } = useLanguage();
  const lang: "ar" | "en" = ctxLang || initialLang;
  const ar = lang === "ar";

  const [shopName, setShopName] = useState(initial.name);
  const [brandColor, setBrandColor] = useState(initial.color);
  const [previewTab, setPreviewTab] = useState<"card" | "wallet" | "bio">("card");
  const [copiedLink, setCopiedLink] = useState(false);

  const displayName = shopName.trim() || (ar ? "كافيه النور" : "Roast & Co.");
  const rewardLabel = initial.reward || (ar ? "قهوة مجانية" : "Free Coffee");
  const target = initial.target || 8;
  const filledStamps = Math.max(1, target - 2);
  const monogram = shopMonogram(displayName);
  const onBrand = textOnBrand(brandColor);
  const hairline = hexWithAlpha(onBrand, 0.16);
  const memberSinceText = formatMemberSince(new Date(), lang);

  const shareUrl = useMemo(() => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://seal-eg.vercel.app";
    const params = new URLSearchParams();
    params.set("name", displayName);
    params.set("color", brandColor);
    params.set("reward", rewardLabel);
    params.set("target", String(target));
    return `${origin}/demo?${params.toString()}`;
  }, [displayName, brandColor, rewardLabel, target]);

  const qrSvg = useMemo(() => {
    try {
      return qrSvgFor(shareUrl, { margin: 0, dark: "#1C1917", light: "#FFFFFF" });
    } catch {
      return "";
    }
  }, [shareUrl]);

  const slugPreview =
    displayName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "your-shop";

  const stampCols = target === 6 ? 3 : target === 10 ? 5 : 4;

  const renderCard = (compact = true) => (
    <div
      dir={ar ? "rtl" : "ltr"}
      className="w-full max-w-[314px] mx-auto overflow-hidden flex flex-col justify-between"
      style={{
        background: brandColor,
        color: onBrand,
        borderRadius: 26,
        boxShadow:
          "0 12px 32px rgba(28,25,23,.18), inset 0 1px 0 rgba(255,255,255,.12)",
      }}
    >
      {/* Card Header: Monogram + Shop Name + Wallet Badge */}
      <div className="px-4 pt-3.5 pb-2.5 flex items-center gap-2.5">
        <div
          className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 font-bold text-[14px] tracking-[0.02em]"
          style={{
            background: hexWithAlpha(onBrand, 0.16),
            border: `1px solid ${hexWithAlpha(onBrand, 0.12)}`,
          }}
        >
          {monogram}
        </div>
        <div className="min-w-0 flex-1">
          <p
            dir="auto"
            style={{ unicodeBidi: "isolate" }}
            className="text-[15px] font-bold leading-tight truncate"
          >
            {displayName}
          </p>
          <p className="text-[11px] opacity-80 leading-tight mt-0.5">
            {ar ? `معانا من ${memberSinceText}` : `Member since ${memberSinceText}`}
          </p>
        </div>
        <span
          className="shrink-0 px-2 py-1 rounded-full text-[10px] font-semibold"
          style={{
            background: hexWithAlpha(onBrand, 0.14),
            border: `1px solid ${hexWithAlpha(onBrand, 0.2)}`,
          }}
        >
          {ar ? "محفظة الموبايل" : "Wallet"}
        </span>
      </div>

      {/* Reward + Progress */}
      <div
        className="mx-4 pt-2.5 pb-3"
        style={{ borderTop: `1px solid ${hairline}` }}
      >
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[10px] font-bold uppercase tracking-[0.1em] opacity-85">
            {ar ? "المكافأة" : "Reward"}
          </span>
          <span
            dir="ltr"
            className="tabular-nums text-[11.5px] font-bold px-2 py-0.5 rounded-full"
            style={{
              background:
                onBrand === "#FFFFFF" ? "rgba(0,0,0,0.24)" : "rgba(255,255,255,0.4)",
            }}
          >
            {filledStamps} / {target}
          </span>
        </div>
        <p
          dir="auto"
          style={{ unicodeBidi: "isolate" }}
          className="text-[17px] font-bold leading-snug truncate mb-2.5"
        >
          {rewardLabel}
        </p>

        {/* Stamp Row: Earned solid vs unearned outline, reward slot same weight */}
        <div
          className="grid gap-2 justify-items-center"
          style={{ gridTemplateColumns: `repeat(${stampCols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: target }).map((_, i) => {
            const isFilled = i < filledStamps;
            return (
              <div
                key={i}
                className="w-full max-w-[36px] aspect-square rounded-full flex items-center justify-center"
                style={{
                  background: isFilled ? "#FFFFFF" : "transparent",
                  border: isFilled
                    ? "1.5px solid transparent"
                    : `1.5px solid ${hexWithAlpha(onBrand, 0.38)}`,
                }}
              >
                {isFilled ? (
                  <RewardIcon id="coffee" size={16} color={brandColor} strokeWidth={2.2} />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* QR Block: card's own padding, ~35-40% of card height */}
      <div className="px-4 pb-4">
        <div
          className={`rounded-[18px] bg-white flex items-center justify-center ${
            compact ? "py-3 px-4" : "py-4 px-4"
          }`}
        >
          <div
            className="w-[104px] h-[104px] [&>svg]:w-full [&>svg]:h-full [&>svg]:block"
            role="img"
            aria-label={ar ? "كود QR للديمو" : "Demo QR code"}
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
        </div>
      </div>
    </div>
  );

  return (
    <main
      dir={ar ? "rtl" : "ltr"}
      className="min-h-dvh bg-[#FBF8F4] text-[#1C1917] px-4 py-5 sm:py-8"
    >
      {/* SCREEN ONE — Single column, one left edge, one width (340px mat rail) */}
      <div className="w-full max-w-[340px] mx-auto space-y-3.5">
        <h1 className="font-display text-[20px] font-bold leading-[1.3] text-[#1C1917]">
          {ar ? (
            <>
              شوف كارت محلك في{" "}
              <span className="whitespace-nowrap">30 ثانية</span>
            </>
          ) : (
            <>
              See your shop&apos;s card in{" "}
              <span className="whitespace-nowrap">30 seconds</span>
            </>
          )}
        </h1>

        <div>
          <label
            htmlFor="demo-shop-name"
            className="block text-[13px] font-semibold text-[#1C1917] mb-1.5"
          >
            {ar ? "اسم محلك" : "Your shop name"}
          </label>
          <input
            id="demo-shop-name"
            type="text"
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            placeholder={ar ? "مثال: كافيه النور" : "e.g. Roast & Co."}
            className="w-full h-[52px] px-4 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[16px] text-[#1C1917]"
          />
        </div>

        {/* Mat + Card (340px mat, 36px radius, 12px padding, 1px #EAE4DC border) */}
        <div>
          <p className="mb-1.5 text-center text-[12px] font-semibold text-[#78716C]">
            {ar ? "كارت الزبون" : "Your customer card"}
          </p>
          <div className="w-full rounded-[36px] border border-[#EAE4DC] bg-[#F7F3ED] p-[12px] shadow-[0_8px_24px_rgba(28,25,23,.08)]">
            {renderCard(true)}
          </div>
        </div>

        {/* Colour chips row: 5 swatches, no labels, no hex box */}
        <div
          className="flex items-center justify-center gap-3 py-0.5"
          role="group"
          aria-label={ar ? "اختر لون الكارت" : "Choose card colour"}
        >
          {COLOR_CHIPS.map((c) => {
            const active = brandColor.toUpperCase() === c;
            return (
              <button
                key={c}
                type="button"
                aria-label={c}
                aria-pressed={active}
                onClick={() => setBrandColor(c)}
                className={`w-8 h-8 rounded-full cursor-pointer transition-transform border-2 ${
                  active ? "border-[#1C1917] scale-110" : "border-white shadow-sm"
                }`}
                style={{ backgroundColor: c }}
              />
            );
          })}
        </div>

        {/* One filled button + Copy link text link */}
        <div className="space-y-2">
          <Link
            href="/login?mode=signup"
            className="w-full h-[52px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[16px] font-semibold inline-flex items-center justify-center transition-colors"
          >
            {ar ? "ابدأ التجربة المجانية" : "Start free trial"}
          </Link>
          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(shareUrl);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 1800);
              }}
              className="text-[12.5px] font-semibold text-[#78716C] hover:text-[#1C1917] underline underline-offset-4 cursor-pointer"
            >
              {copiedLink
                ? ar
                  ? "تم نسخ الرابط"
                  : "Copied demo link"
                : ar
                  ? "نسخ رابط الديمو"
                  : "Copy demo link"}
            </button>
          </div>
        </div>
      </div>

      {/* SCREEN TWO — Below the fold: 3-part segmented control + fixed-height frame */}
      <section className="w-full max-w-[340px] mx-auto mt-12 pt-8 border-t border-[#EAE4DC] space-y-4">
        <div className="space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#A8532A]">
            {ar ? "المعاينة" : "Previews"}
          </p>
          <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
            {ar ? "شوف تجربة العميل كاملة" : "See the full guest experience"}
          </h2>
        </div>

        {/* 3 equal parts, full width, never wraps at 390 */}
        <div
          role="tablist"
          className="grid grid-cols-3 w-full p-1 rounded-[14px] bg-white border border-[#EAE4DC]"
        >
          {(
            [
              ["card", ar ? "الكارت" : "Card"],
              ["wallet", ar ? "تنبيه المحفظة" : "Wallet alert"],
              ["bio", ar ? "صفحة الروابط" : "Bio link"],
            ] as const
          ).map(([k, label]) => {
            const active = previewTab === k;
            return (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPreviewTab(k)}
                className={`h-10 px-1 rounded-[10px] text-[12px] font-semibold whitespace-nowrap truncate transition-colors cursor-pointer ${
                  active ? "bg-[#1C1917] text-white" : "text-[#78716C] hover:text-[#1C1917]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Fixed-size frame so switching tabs never changes page height */}
        <div className="w-full h-[380px] rounded-[22px] border border-[#EAE4DC] bg-white p-6 flex items-center justify-center overflow-hidden">
          {previewTab === "card" && (
            <div className="w-full max-w-[290px] scale-[0.9] origin-center">
              {renderCard(false)}
            </div>
          )}

          {previewTab === "wallet" && (
            <div className="w-full h-full rounded-[20px] bg-[#1C1917] text-white p-4 flex flex-col justify-between">
              <div className="text-center pt-1">
                <p className="text-[11px] text-white/65">Apple Wallet · Google Wallet</p>
                <p className="text-[38px] font-light leading-none tracking-tight tabular-nums mt-1">
                  19:45
                </p>
              </div>
              <div className="space-y-2.5">
                <div className="rounded-[14px] bg-white/12 border border-white/15 p-3 flex items-center gap-2.5">
                  <div
                    className="w-9 h-9 rounded-[10px] flex items-center justify-center font-bold text-[13px] shrink-0"
                    style={{ backgroundColor: brandColor, color: onBrand }}
                  >
                    {monogram}
                  </div>
                  <div className="min-w-0 flex-1 text-start">
                    <p
                      dir="auto"
                      style={{ unicodeBidi: "isolate" }}
                      className="text-[12.5px] font-bold truncate"
                    >
                      {displayName}
                    </p>
                    <p className="text-[11.5px] text-white/85 leading-snug line-clamp-2">
                      {ar
                        ? `اتضافلك ختم في ${displayName} — فاضل 2 على ${rewardLabel}`
                        : `+1 stamp at ${displayName} — 2 more for ${rewardLabel}`}
                    </p>
                  </div>
                </div>
                <div className="rounded-[14px] bg-white/12 border border-white/15 p-3 flex items-center gap-2.5">
                  <div
                    className="w-9 h-9 rounded-[10px] flex items-center justify-center font-bold text-[13px] shrink-0"
                    style={{ backgroundColor: brandColor, color: onBrand }}
                  >
                    {monogram}
                  </div>
                  <div className="min-w-0 flex-1 text-start">
                    <p
                      dir="auto"
                      style={{ unicodeBidi: "isolate" }}
                      className="text-[12.5px] font-bold truncate"
                    >
                      {displayName}
                    </p>
                    <p className="text-[11.5px] text-white/85 leading-snug line-clamp-2">
                      {ar
                        ? `أنت قريب من ${displayName} — معاك ${filledStamps} من ${target}`
                        : `You're near ${displayName} — ${filledStamps} of ${target} stamps ready`}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {previewTab === "bio" && (
            <div className="w-full h-full rounded-[18px] bg-[#F7F3ED] border border-[#EAE4DC] p-3.5 flex flex-col justify-between">
              <div
                className="rounded-[14px] p-3.5 text-center space-y-1"
                style={{ backgroundColor: brandColor, color: onBrand }}
              >
                <div
                  className="mx-auto w-10 h-10 rounded-[10px] flex items-center justify-center font-bold text-[14px]"
                  style={{ background: hexWithAlpha(onBrand, 0.18) }}
                >
                  {monogram}
                </div>
                <p
                  dir="auto"
                  style={{ unicodeBidi: "isolate" }}
                  className="font-bold text-[15px] truncate"
                >
                  {displayName}
                </p>
                <p className="text-[11px] opacity-80 font-mono truncate" dir="ltr">
                  /b/{slugPreview}
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="rounded-[10px] bg-white p-2 text-center text-[12px] font-semibold text-[#1C1917] border border-[#EAE4DC] truncate">
                  {ar ? `كارت الولاء — ${rewardLabel}` : `Loyalty Card — ${rewardLabel}`}
                </div>
                <div className="rounded-[10px] bg-white p-2 text-center text-[12px] font-semibold text-[#1C1917] border border-[#EAE4DC]">
                  {ar ? "المنيو" : "Menu"}
                </div>
                <div className="rounded-[10px] bg-white p-2 text-center text-[12px] font-semibold text-[#1C1917] border border-[#EAE4DC]">
                  {ar ? "تواصل واتساب" : "WhatsApp"}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full max-w-[340px] mx-auto mt-10 pt-6 border-t border-[#EAE4DC] text-[12.5px] text-[#78716C] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Link href="/terms" className="hover:text-[#1C1917]">
            {ar ? "الشروط" : "Terms"}
          </Link>
          <Link href="/privacy" className="hover:text-[#1C1917]">
            {ar ? "الخصوصية" : "Privacy"}
          </Link>
          <Link href="/" className="hover:text-[#1C1917]">
            {ar ? "الرئيسية" : "Home"}
          </Link>
        </div>
        <button
          type="button"
          onClick={toggleLang}
          className="font-semibold text-[#1C1917] hover:text-[#A8532A] cursor-pointer"
        >
          {ar ? "EN" : "عربي"}
        </button>
      </footer>
    </main>
  );
}
