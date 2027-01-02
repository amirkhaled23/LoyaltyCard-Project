"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { qrSvgFor } from "@/lib/qr-svg";
import { hexWithAlpha, textOnBrand } from "@/lib/color";
import { formatMemberSince } from "@/components/CustomerCard";
import { CardPreview } from "@/components/CardPreview";
import { SealMark } from "@/components/SealMark";

const COLOR_CHIPS = [
  "#A8532A",
  "#2D1E18",
  "#6B2D38",
  "#1B4332",
  "#1E334D",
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
  const [rewardLabel, setRewardLabel] = useState(initial.reward);
  const [target, setTarget] = useState(initial.target || 8);
  const [previewTab, setPreviewTab] = useState<"card" | "wallet" | "bio">("card");
  const [copiedLink, setCopiedLink] = useState(false);

  const displayName = shopName.trim() || (ar ? "كافيه النور" : "Roast & Co.");
  const cleanReward = rewardLabel.trim() || (ar ? "قهوة مجانية" : "Free Coffee");
  const monogram = shopMonogram(displayName);
  const onBrand = textOnBrand(brandColor);

  const shareUrl = useMemo(() => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://seal-eg.vercel.app";
    const params = new URLSearchParams();
    params.set("name", displayName);
    params.set("color", brandColor);
    params.set("reward", cleanReward);
    params.set("target", String(target));
    return `${origin}/demo?${params.toString()}`;
  }, [displayName, brandColor, cleanReward, target]);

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

  return (
    <div dir={ar ? "rtl" : "ltr"} className="min-h-dvh bg-[#F7F3EF] text-[#1C1917]">
      {/* Minimal Clean Top Bar */}
      <header className="border-b border-[#E7DFD6] bg-white/80 backdrop-blur-sm">
        <div className="max-w-[1040px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <SealMark className="w-8 h-8 rounded-[10px] border border-[#E7DFD6]" priority />
            <span className="font-display text-[18px] font-bold text-[#1C1917]">
              {ar ? "سيل" : "Seal"}
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleLang}
              className="h-9 px-3 rounded-full border border-[#E7DFD6] bg-white text-[13px] font-semibold text-[#1C1917] hover:border-[#A8532A]/40 cursor-pointer transition-colors"
            >
              {ar ? "EN" : "عربي"}
            </button>
            <Link
              href="/login?mode=signup"
              className="h-9 px-4 rounded-[10px] bg-[#A8532A] hover:bg-[#934621] text-white text-[13px] font-semibold inline-flex items-center transition-colors"
            >
              {ar ? "ابدأ مجاناً" : "Start free trial"}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-[1040px] mx-auto px-5 md:px-8 py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Column: Clean Card Studio Controls */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <p className="eyebrow">
                {ar ? "تجربة تفاعلية" : "Interactive Card Studio"}
              </p>
              <h1 className="font-display text-[28px] md:text-[36px] font-bold leading-[1.2] tracking-[-0.02em] text-[#1C1917]">
                {ar ? (
                  <>
                    شوف كارت محلك في{" "}
                    <span className="whitespace-nowrap text-[#A8532A]">30 ثانية</span>
                  </>
                ) : (
                  <>
                    See your shop&apos;s card in{" "}
                    <span className="whitespace-nowrap text-[#A8532A]">30 seconds</span>
                  </>
                )}
              </h1>
              <p className="text-[15px] leading-[24px] text-[#5C554E]">
                {ar
                  ? "اكتب اسم محلك واختار اللون والمكافأة وهتشوف شكل الكارت عند العميل فوراً."
                  : "Type your shop name, pick your colour, and see the live card your customers will carry."}
              </p>
            </div>

            <div className="bg-white rounded-[24px] border border-[#E7DFD6] p-6 space-y-5 shadow-[0_6px_24px_rgba(28,25,23,0.04)]">
              {/* Shop Name */}
              <div>
                <label
                  htmlFor="demo-shop-name"
                  className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                >
                  {ar ? "اسم محلك" : "Your shop name"}
                </label>
                <input
                  id="demo-shop-name"
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder={ar ? "مثال: كافيه النور" : "e.g. Roast & Co."}
                  className="w-full h-[48px] px-4 rounded-[12px] border border-[#E7DFD6] bg-[#F7F3EF] text-[15px] text-[#1C1917] focus:outline-none focus:border-[#A8532A]"
                />
              </div>

              {/* Reward & Stamp Count */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="demo-reward"
                    className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                  >
                    {ar ? "المكافأة" : "Reward"}
                  </label>
                  <input
                    id="demo-reward"
                    type="text"
                    value={rewardLabel}
                    onChange={(e) => setRewardLabel(e.target.value)}
                    placeholder={ar ? "قهوة مجانية" : "Free Coffee"}
                    className="w-full h-[48px] px-4 rounded-[12px] border border-[#E7DFD6] bg-[#F7F3EF] text-[15px] text-[#1C1917] focus:outline-none focus:border-[#A8532A]"
                  />
                </div>

                <div>
                  <span className="block text-[14px] font-semibold text-[#1C1917] mb-1.5">
                    {ar ? "عدد الأختام" : "Stamps needed"}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-[12px] bg-[#F7F3EF] border border-[#E7DFD6] h-[48px]">
                    {[6, 8, 10].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setTarget(n)}
                        className={`rounded-[9px] text-[14px] font-semibold transition-colors cursor-pointer ${
                          target === n
                            ? "bg-white text-[#1C1917] shadow-sm"
                            : "text-[#5C554E] hover:text-[#1C1917]"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Brand Colour Chips */}
              <div>
                <span className="block text-[14px] font-semibold text-[#1C1917] mb-2">
                  {ar ? "لون البراند" : "Brand colour"}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  {COLOR_CHIPS.map((c) => {
                    const active = brandColor.toUpperCase() === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        aria-label={c}
                        aria-pressed={active}
                        onClick={() => setBrandColor(c)}
                        className={`w-9 h-9 rounded-full cursor-pointer transition-transform border-2 ${
                          active
                            ? "border-[#1C1917] scale-110"
                            : "border-white shadow-sm hover:scale-105"
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Primary CTA + Copy Link */}
              <div className="pt-2 border-t border-[#E7DFD6] flex flex-col sm:flex-row items-center gap-3">
                <Link
                  href="/login?mode=signup"
                  className="w-full sm:flex-1 h-[48px] px-6 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold inline-flex items-center justify-center transition-colors"
                >
                  {ar ? "ابدأ التجربة المجانية" : "Start free trial"}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(shareUrl);
                    setCopiedLink(true);
                    setTimeout(() => setCopiedLink(false), 1800);
                  }}
                  className="w-full sm:w-auto h-[48px] px-5 rounded-[12px] border border-[#E7DFD6] bg-white hover:border-[#A8532A]/40 text-[14px] font-semibold text-[#1C1917] cursor-pointer transition-colors"
                >
                  {copiedLink
                    ? ar
                      ? "تم النسخ ✓"
                      : "Copied ✓"
                    : ar
                      ? "نسخ رابط الديمو"
                      : "Copy demo link"}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Live Studio Preview */}
          <div className="lg:col-span-6 space-y-4">
            {/* 3-Part Segmented Control */}
            <div
              role="tablist"
              className="grid grid-cols-3 w-full max-w-[360px] mx-auto p-1 rounded-[12px] bg-white border border-[#E7DFD6]"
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
                    className={`h-9 px-2 rounded-[9px] text-[13px] font-semibold whitespace-nowrap truncate transition-colors cursor-pointer ${
                      active
                        ? "bg-[#24211F] text-white"
                        : "text-[#5C554E] hover:text-[#1C1917]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {previewTab === "card" && (
              <CardPreview
                qrSvg={qrSvg}
                shopName={displayName}
                logoUrl={null}
                brandColor={brandColor}
                rewardTarget={target}
                rewardLabel={cleanReward}
                program="stamps"
              />
            )}

            {previewTab === "wallet" && (
              <div className="w-full max-w-[360px] mx-auto rounded-[36px] border border-[#E7DFD6] bg-white p-3 shadow-[0_8px_24px_rgba(28,25,23,.08)]">
                <div className="rounded-[26px] bg-[#1C1917] text-white p-5 space-y-5 min-h-[420px] flex flex-col justify-between">
                  <div className="text-center pt-4">
                    <p className="text-[12px] text-white/65">
                      Apple Wallet · Google Wallet
                    </p>
                    <p className="text-[44px] font-light leading-none tracking-tight tabular-nums mt-1">
                      19:45
                    </p>
                  </div>

                  <div className="space-y-3 pb-2">
                    <div className="rounded-[16px] bg-white/12 border border-white/15 p-3.5 flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-[10px] flex items-center justify-center font-bold text-[14px] shrink-0"
                        style={{ backgroundColor: brandColor, color: onBrand }}
                      >
                        {monogram}
                      </div>
                      <div className="min-w-0 flex-1 text-start">
                        <p
                          dir="auto"
                          style={{ unicodeBidi: "isolate" }}
                          className="text-[13px] font-bold truncate"
                        >
                          {displayName}
                        </p>
                        <p className="text-[12px] text-white/85 leading-snug">
                          {ar
                            ? `اتضافلك ختم في ${displayName} — فاضل 1 على ${cleanReward}`
                            : `+1 stamp at ${displayName} — 1 more for ${cleanReward}`}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-[16px] bg-white/12 border border-white/15 p-3.5 flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-[10px] flex items-center justify-center font-bold text-[14px] shrink-0"
                        style={{ backgroundColor: brandColor, color: onBrand }}
                      >
                        {monogram}
                      </div>
                      <div className="min-w-0 flex-1 text-start">
                        <p
                          dir="auto"
                          style={{ unicodeBidi: "isolate" }}
                          className="text-[13px] font-bold truncate"
                        >
                          {displayName}
                        </p>
                        <p className="text-[12px] text-white/85 leading-snug">
                          {ar
                            ? `أنت قريب من ${displayName} — كارتك جاهز`
                            : `Near ${displayName} — your card is ready`}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {previewTab === "bio" && (
              <div className="w-full max-w-[360px] mx-auto rounded-[36px] border border-[#E7DFD6] bg-white p-3 shadow-[0_8px_24px_rgba(28,25,23,.08)]">
                <div className="rounded-[26px] bg-[#F7F3EF] border border-[#E7DFD6] p-4 space-y-3 min-h-[420px] flex flex-col justify-between">
                  <div
                    className="rounded-[18px] p-5 text-center space-y-1.5"
                    style={{ backgroundColor: brandColor, color: onBrand }}
                  >
                    <div
                      className="mx-auto w-12 h-12 rounded-[12px] flex items-center justify-center font-bold text-[16px]"
                      style={{ background: hexWithAlpha(onBrand, 0.18) }}
                    >
                      {monogram}
                    </div>
                    <p
                      dir="auto"
                      style={{ unicodeBidi: "isolate" }}
                      className="font-bold text-[17px] truncate"
                    >
                      {displayName}
                    </p>
                    <p className="text-[12px] opacity-80 font-mono truncate" dir="ltr">
                      /b/{slugPreview}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="rounded-[12px] bg-white p-3 text-center text-[13px] font-semibold text-[#1C1917] border border-[#E7DFD6] truncate">
                      {ar ? `كارت الولاء — ${cleanReward}` : `Loyalty Card — ${cleanReward}`}
                    </div>
                    <div className="rounded-[12px] bg-white p-3 text-center text-[13px] font-semibold text-[#1C1917] border border-[#E7DFD6]">
                      {ar ? "المنيو" : "Menu"}
                    </div>
                    <div className="rounded-[12px] bg-white p-3 text-center text-[13px] font-semibold text-[#1C1917] border border-[#E7DFD6]">
                      {ar ? "تواصل واتساب" : "WhatsApp"}
                    </div>
                    <div className="rounded-[12px] bg-white p-3 text-center text-[13px] font-semibold text-[#1C1917] border border-[#E7DFD6]">
                      {ar ? "الاتجاهات على الخريطة" : "Directions"}
                    </div>
                  </div>

                  <p className="text-center text-[11px] text-[#78716C]">
                    {formatMemberSince(new Date(), lang)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="max-w-[1040px] mx-auto px-5 md:px-8 py-6 border-t border-[#E7DFD6] text-[13px] text-[#78716C] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          <Link href="/" className="hover:text-[#1C1917]">
            {ar ? "الرئيسية" : "Home"}
          </Link>
          <Link href="/pricing" className="hover:text-[#1C1917]">
            {ar ? "الأسعار" : "Pricing"}
          </Link>
          <Link href="/terms" className="hover:text-[#1C1917]">
            {ar ? "الشروط" : "Terms"}
          </Link>
          <Link href="/privacy" className="hover:text-[#1C1917]">
            {ar ? "الخصوصية" : "Privacy"}
          </Link>
        </div>
        <span>© {new Date().getFullYear()} Seal</span>
      </footer>
    </div>
  );
}
