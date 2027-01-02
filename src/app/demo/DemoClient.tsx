"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { qrSvgFor } from "@/lib/qr-svg";
import { textOnBrand } from "@/lib/color";
import { CustomerCard, formatMemberSince } from "@/components/CustomerCard";
import { WalletPassPreview } from "@/components/WalletPassPreview";
import { GooglePassPreview } from "@/components/GooglePassPreview";
import { SealMark } from "@/components/SealMark";
import { walletDesign } from "@/lib/wallet-card";
import {
  AppleWalletIcon,
  GoogleWalletIcon,
} from "@/components/landing/WalletBrandIcons";

const COLOR_CHIPS = [
  "#A8532A",
  "#2D1E18",
  "#6B2D38",
  "#1B4332",
  "#1E334D",
] as const;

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
  const [stamps, setStamps] = useState(Math.max(1, (initial.target || 8) - 2));
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const [walletMode, setWalletMode] = useState<"web" | "apple" | "google">("web");
  const [copiedLink, setCopiedLink] = useState(false);

  function handlePhotoUpload(file: File | null) {
    if (!file) return;
    setUploadErr(null);
    const reader = new FileReader();
    reader.onerror = () => {
      setUploadErr(ar ? "تعذر قراءة الصورة" : "Could not read image");
    };
    reader.onload = () => {
      const rawUrl = typeof reader.result === "string" ? reader.result : "";
      if (!rawUrl) return;
      const img = new Image();
      img.onload = () => {
        try {
          const maxSide = 720;
          const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round((img.width || maxSide) * scale));
          const h = Math.max(1, Math.round((img.height || maxSide) * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            setLogoUrl(canvas.toDataURL("image/jpeg", 0.88));
            return;
          }
        } catch {
          // Fall back to raw data URL if canvas resize fails.
        }
        setLogoUrl(rawUrl);
      };
      img.onerror = () => setLogoUrl(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  }

  const displayName = shopName.trim() || (ar ? "كافيه النور" : "Roast & Co.");
  const cleanReward = rewardLabel.trim() || (ar ? "قهوة مجانية" : "Free Coffee");
  const onBrand = textOnBrand(brandColor);
  const design = walletDesign({ brand_color: brandColor });
  const filledCount = Math.min(stamps, target);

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

  return (
    <div dir={ar ? "rtl" : "ltr"} className="min-h-dvh bg-[#F7F3EF] text-[#1C1917]">
      {/* Clean Top Bar */}
      <header className="border-b border-[#E7DFD6] bg-white/85 backdrop-blur-sm">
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Step 1: Enter shop details */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <p className="eyebrow">
                {ar ? "جرب كارت محلك" : "30-Second Preview"}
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
                  ? "اكتب اسم محلك واختار اللون، وبعدها شوف شكل الكارت على الموبايل وجوّه Apple و Google Wallet."
                  : "Type your shop name and pick your colour to preview your customer card and mobile wallet pass."}
              </p>
            </div>

            <div className="bg-white rounded-[24px] border border-[#E7DFD6] p-6 space-y-5 shadow-[0_6px_24px_rgba(28,25,23,0.04)]">
              {/* Shop Name */}
              <div>
                <label
                  htmlFor="demo-shop-name"
                  className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                >
                  {ar ? "1. اسم محلك" : "1. Your shop name"}
                </label>
                <input
                  id="demo-shop-name"
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder={ar ? "مثال: كافيه النور" : "e.g. Roast & Co."}
                  className="w-full h-[50px] px-4 rounded-[12px] border border-[#E7DFD6] bg-[#F7F3EF] text-[15px] text-[#1C1917] focus:outline-none focus:border-[#A8532A]"
                />
              </div>

              {/* Reward & Stamp Count */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="demo-reward"
                    className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                  >
                    {ar ? "2. المكافأة" : "2. Reward"}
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
                    {ar ? "عدد الأختام" : "Stamps"}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-[12px] bg-[#F7F3EF] border border-[#E7DFD6] h-[48px]">
                    {[6, 8, 10].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setTarget(n);
                          setStamps(Math.max(1, n - 2));
                        }}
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
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="block text-[14px] font-semibold text-[#1C1917] mb-2">
                    {ar ? "3. لون الكارت" : "3. Card colour"}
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

                {/* Optional Photo / Logo Upload (styled button, no raw native file input) */}
                <div>
                  <span className="block text-[14px] font-semibold text-[#1C1917] mb-2">
                    {ar ? "4. صورة / لوجو (اختياري)" : "4. Photo / Logo (optional)"}
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center justify-center h-9 px-3.5 rounded-[10px] border border-[#E7DFD6] bg-[#F7F3EF] hover:border-[#A8532A]/45 text-[13px] font-semibold text-[#1C1917] cursor-pointer transition-colors">
                      {logoUrl
                        ? ar
                          ? "تغيير الصورة"
                          : "Change photo"
                        : ar
                          ? "رفع صورة"
                          : "Upload photo"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          handlePhotoUpload(e.target.files?.[0] || null);
                          e.target.value = "";
                        }}
                        className="sr-only"
                      />
                    </label>
                    {logoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setLogoUrl(null);
                          setUploadErr(null);
                        }}
                        className="h-9 px-2.5 text-[12.5px] font-semibold text-[#78716C] hover:text-[#1C1917] cursor-pointer"
                      >
                        {ar ? "حذف" : "Remove"}
                      </button>
                    )}
                  </div>
                  {uploadErr && (
                    <p className="mt-1 text-[12px] text-[#C0362C]">{uploadErr}</p>
                  )}
                </div>
              </div>

              {/* CTA */}
              <div className="pt-3 border-t border-[#E7DFD6] space-y-2.5">
                <Link
                  href="/login?mode=signup"
                  className="w-full h-[52px] px-6 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold inline-flex items-center justify-center transition-colors"
                >
                  {ar ? "ابدأ تجربتك المجانية 14 يوم" : "Start your 14-day free trial"}
                </Link>
                <div className="flex items-center justify-between text-[13px] text-[#78716C] pt-1">
                  <span>
                    {ar ? "399 ج.م / شهر · بدون كارت بنكي" : "399 EGP / mo · No card needed"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(shareUrl);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 1800);
                    }}
                    className="font-semibold text-[#A8532A] hover:text-[#934621] underline underline-offset-4 cursor-pointer"
                  >
                    {copiedLink
                      ? ar
                        ? "تم النسخ ✓"
                        : "Copied ✓"
                      : ar
                        ? "نسخ رابط الديمو"
                        : "Copy link"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Live Card & Wallet Pass Preview */}
          <div className="lg:col-span-6 space-y-4">
            {/* Simple View Switch: Customer Card | Apple Wallet | Google Wallet */}
            <div className="w-full max-w-[360px] mx-auto grid grid-cols-3 gap-1 p-1 rounded-[12px] bg-white border border-[#E7DFD6]">
              <button
                type="button"
                onClick={() => setWalletMode("web")}
                className={`h-9 rounded-[9px] text-[12.5px] font-semibold transition-colors cursor-pointer ${
                  walletMode === "web"
                    ? "bg-[#24211F] text-white"
                    : "text-[#5C554E] hover:text-[#1C1917]"
                }`}
              >
                {ar ? "كارت العميل" : "Web Card"}
              </button>
              <button
                type="button"
                onClick={() => setWalletMode("apple")}
                className={`h-9 rounded-[9px] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  walletMode === "apple"
                    ? "bg-[#24211F] text-white"
                    : "text-[#5C554E] hover:text-[#1C1917]"
                }`}
              >
                <AppleWalletIcon className="w-[15px] h-[13px] shrink-0" />
                <span>Apple</span>
              </button>
              <button
                type="button"
                onClick={() => setWalletMode("google")}
                className={`h-9 rounded-[9px] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  walletMode === "google"
                    ? "bg-[#24211F] text-white"
                    : "text-[#5C554E] hover:text-[#1C1917]"
                }`}
              >
                <GoogleWalletIcon className="w-[15px] h-[13px] shrink-0" />
                <span>Google</span>
              </button>
            </div>

            {/* Preview Mat */}
            <div className="w-full max-w-[360px] mx-auto rounded-[36px] border border-[#E7DFD6] bg-white p-3 shadow-[0_8px_24px_rgba(28,25,23,.08)]">
              {walletMode === "web" && (
                <CustomerCard
                  lang={lang}
                  shopName={displayName}
                  logoUrl={logoUrl}
                  brandColor={brandColor}
                  memberName={ar ? "مريم أحمد" : "Mariam Ahmed"}
                  memberSince={formatMemberSince(new Date(), lang)}
                  stamps={filledCount}
                  program="stamps"
                  rewardTarget={target}
                  rewardLabel={cleanReward}
                  qrSvg={qrSvg}
                />
              )}

              {walletMode === "apple" && (
                <div className="rounded-[26px] bg-[#F4F1ED] p-3 space-y-3">
                  {/* Live Wallet Notification */}
                  <div className="rounded-[14px] bg-white border border-[#E7DFD6] p-2.5 flex items-center gap-2.5 shadow-sm">
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={logoUrl}
                        alt={displayName}
                        className="w-8 h-8 rounded-[8px] object-cover shrink-0"
                      />
                    ) : (
                      <div
                        className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[12px] font-bold shrink-0"
                        style={{ backgroundColor: brandColor, color: onBrand }}
                      >
                        {displayName.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1 text-start">
                      <p dir="auto" className="text-[12px] font-bold text-[#1C1917] truncate">
                        {displayName}
                      </p>
                      <p className="text-[11px] text-[#5C554E] truncate">
                        {filledCount >= target
                          ? ar
                            ? `مكافأتك جاهزة: ${cleanReward}`
                            : `Reward unlocked: ${cleanReward}`
                          : ar
                            ? `+1 ختم! معاك ${filledCount} من ${target}`
                            : `+1 stamp! ${filledCount} of ${target} collected`}
                      </p>
                    </div>
                  </div>

                  <WalletPassPreview
                    shopName={displayName}
                    logoUrl={logoUrl}
                    logoFit="cover"
                    stripUrl={logoUrl}
                    memberName={ar ? "مريم" : "Mariam"}
                    rewardLabel={cleanReward}
                    count={filledCount}
                    target={target}
                    mode="stamps"
                    bg={design.bg}
                    fg={design.fg}
                    labelColor={design.label}
                    qrSvg={qrSvg}
                    lang={lang}
                    code="4021 8837 1190"
                  />
                </div>
              )}

              {walletMode === "google" && (
                <div className="rounded-[26px] bg-white p-3 space-y-3">
                  <div className="rounded-[14px] bg-[#F7F3EF] border border-[#E7DFD6] p-2.5 flex items-center gap-2.5">
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={logoUrl}
                        alt={displayName}
                        className="w-8 h-8 rounded-[8px] object-cover shrink-0"
                      />
                    ) : (
                      <div
                        className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[12px] font-bold shrink-0"
                        style={{ backgroundColor: brandColor, color: onBrand }}
                      >
                        {displayName.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1 text-start">
                      <p dir="auto" className="text-[12px] font-bold text-[#1C1917] truncate">
                        {displayName}
                      </p>
                      <p className="text-[11px] text-[#5C554E] truncate">
                        {filledCount >= target
                          ? ar
                            ? `مكافأتك جاهزة: ${cleanReward}`
                            : `Reward unlocked: ${cleanReward}`
                          : ar
                            ? `+1 ختم! معاك ${filledCount} من ${target}`
                            : `+1 stamp! ${filledCount} of ${target} collected`}
                      </p>
                    </div>
                  </div>

                  <GooglePassPreview
                    shopName={displayName}
                    logoUrl={logoUrl}
                    stripUrl={logoUrl}
                    memberName={ar ? "مريم" : "Mariam"}
                    rewardLabel={cleanReward}
                    count={filledCount}
                    target={target}
                    mode="stamps"
                    bg={design.bg}
                    qrSvg={qrSvg}
                    code="4021 8837 1190"
                    lang={lang}
                  />
                </div>
              )}
            </div>

            {/* Interactive +1 Stamp + Download Custom Card to Phone */}
            <div className="w-full max-w-[360px] mx-auto space-y-2">
              <button
                type="button"
                onClick={() =>
                  setStamps((prev) => (prev >= target ? 1 : prev + 1))
                }
                className="w-full h-10 rounded-[12px] border border-[#E7DFD6] bg-white hover:border-[#A8532A]/45 text-[13.5px] font-semibold text-[#A8532A] cursor-pointer transition-colors"
              >
                {filledCount >= target
                  ? ar
                    ? "المكافأة جاهزة — إعادة التجربة"
                    : "Reward unlocked — Reset stamps"
                  : ar
                    ? "+ جرّب إضافة ختم على الكارت"
                    : "+ Try adding a stamp"}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`/api/demo/apple-pass?name=${encodeURIComponent(
                    displayName
                  )}&color=${encodeURIComponent(
                    brandColor
                  )}&reward=${encodeURIComponent(
                    cleanReward
                  )}&target=${target}&stamps=${filledCount}`}
                  className="h-10 px-3 rounded-[12px] bg-[#1C1917] hover:bg-black text-white text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <AppleWalletIcon className="w-[15px] h-[13px] shrink-0" />
                  <span>{ar ? "نزّل على Apple Wallet" : "Add to Apple Wallet"}</span>
                </a>
                <a
                  href="/api/wallet/google/R_KIsgX9t-8QFsxC"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-3 rounded-[12px] border border-[#E7DFD6] bg-white hover:border-[#A8532A]/45 text-[#1C1917] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <GoogleWalletIcon className="w-[15px] h-[13px] shrink-0" />
                  <span>{ar ? "جرّب Google Wallet" : "Try Google Wallet"}</span>
                </a>
              </div>
            </div>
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
