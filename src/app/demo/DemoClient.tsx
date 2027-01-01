"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CustomerCard } from "@/components/CustomerCard";
import { useLanguage } from "@/lib/i18n";
import { qrSvgFor } from "@/lib/qr-svg";
import { BUSINESS_CATEGORIES, type BusinessCategory } from "@/lib/shop-extras";
import { nearbyDefaultMessage } from "@/lib/card-messages";

const COLOR_SWATCHES = [
  "#A8532A",
  "#1C1917",
  "#1F4E5F",
  "#1F7A4D",
  "#6B3A2E",
  "#7C2D12",
  "#3730A3",
  "#9D174D",
];

function extractDominantColor(dataUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const size = 48;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 180) continue;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          if (max > 240 && min > 235) continue; // skip white background
          if (max < 25) continue; // skip near-black
          const sat = max === 0 ? 0 : (max - min) / max;
          const weight = sat > 0.18 ? 3 : 1;
          const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
          const prev = buckets.get(key);
          if (prev) {
            prev.count += weight;
            prev.r += r * weight;
            prev.g += g * weight;
            prev.b += b * weight;
          } else {
            buckets.set(key, { count: weight, r: r * weight, g: g * weight, b: b * weight });
          }
        }
        let best: { count: number; r: number; g: number; b: number } | null = null;
        for (const v of buckets.values()) {
          if (!best || v.count > best.count) best = v;
        }
        if (!best || best.count === 0) return resolve(null);
        const rr = Math.round(best.r / best.count).toString(16).padStart(2, "0");
        const gg = Math.round(best.g / best.count).toString(16).padStart(2, "0");
        const bb = Math.round(best.b / best.count).toString(16).padStart(2, "0");
        resolve(`#${rr}${gg}${bb}`.toUpperCase());
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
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
    mode: "stamps" | "points";
    lat: string;
    lng: string;
  };
  initialLang?: "ar" | "en";
}) {
  const { lang: ctxLang, toggleLang } = useLanguage();
  const lang: "ar" | "en" = ctxLang || initialLang;
  const ar = lang === "ar";
  const [mapsUrl, setMapsUrl] = useState("");
  const [mapsBusy, setMapsBusy] = useState(false);
  const [mapsStatus, setMapsStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const [shopName, setShopName] = useState(initial.name);
  const [brandColor, setBrandColor] = useState(initial.color);
  const [rewardLabel, setRewardLabel] = useState(initial.reward);
  const [target, setTarget] = useState(initial.target);
  const [mode, setMode] = useState<"stamps" | "points">(initial.mode);
  const [category, setCategory] = useState<BusinessCategory>("cafe");
  const [lat, setLat] = useState(initial.lat);
  const [lng, setLng] = useState(initial.lng);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [demoCount, setDemoCount] = useState(initial.mode === "points" ? 120 : 3);
  const [previewTab, setPreviewTab] = useState<"card" | "wallet" | "bio">("card");
  const [copiedLink, setCopiedLink] = useState(false);

  const shareUrl = useMemo(() => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://seal-eg.vercel.app";
    const params = new URLSearchParams();
    params.set("name", shopName.trim() || (ar ? "كافيه النور" : "Roast & Co."));
    params.set("color", brandColor);
    params.set("reward", rewardLabel.trim() || (ar ? "قهوة مجانية" : "Free Coffee"));
    params.set("target", String(target));
    params.set("mode", mode);
    if (lat && lng) {
      params.set("lat", lat);
      params.set("lng", lng);
    }
    return `${origin}/demo?${params.toString()}`;
  }, [shopName, brandColor, rewardLabel, target, mode, lat, lng, ar]);

  const qrSvg = useMemo(() => {
    try {
      return qrSvgFor(shareUrl, { margin: 0, dark: "#1C1917", light: "#FFFFFF" });
    } catch {
      return "";
    }
  }, [shareUrl]);

  async function handleResolveMaps() {
    const raw = mapsUrl.trim();
    if (!raw) return;
    setMapsBusy(true);
    setMapsStatus(null);
    try {
      const res = await fetch("/api/demo/resolve-maps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: raw }),
      });
      const data = (await res.json()) as {
        latitude?: number | null;
        longitude?: number | null;
        placeName?: string;
        error?: string;
      };
      if (!res.ok) {
        setMapsStatus({
          ok: false,
          text: ar
            ? "مقدرناش نقرأ الرابط — تأكد إنه رابط Google Maps صحيح."
            : "Could not read link — paste a valid Google Maps link.",
        });
        return;
      }
      if (data.placeName) setShopName(data.placeName);
      if (typeof data.latitude === "number" && typeof data.longitude === "number") {
        setLat(String(data.latitude));
        setLng(String(data.longitude));
      }
      setMapsStatus({
        ok: true,
        text: ar
          ? `تم تجهيز ${data.placeName || "المحل"}${
              data.latitude ? ` · اللوكيشن اتسحب ✓` : ""
            }`
          : `Ready: ${data.placeName || "Shop"}${data.latitude ? " · Location loaded ✓" : ""}`,
      });
    } catch {
      setMapsStatus({
        ok: false,
        text: ar ? "خطأ اتصال — جرّب تاني." : "Network error — try again.",
      });
    } finally {
      setMapsBusy(false);
    }
  }

  function handleLogoUpload(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      setLogoUrl(dataUrl);
      const color = await extractDominantColor(dataUrl);
      if (color) setBrandColor(color);
    };
    reader.readAsDataURL(file);
  }

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    ar
      ? `دي معاينة حية لكارت الولاء الرقمي بتاع «${shopName}» على سيل (Seal) 🎁\nجرّب تختم الكارت وتشوف إشعار Apple Wallet وصفحة الـ Bio Link من موبايلك:\n${shareUrl}`
      : `Here's a live loyalty card demo for ${shopName} on Seal 🎁\nTry stamping it and previewing Apple Wallet + Bio Link right on your phone:\n${shareUrl}`
  )}`;

  const step = mode === "points" ? 50 : 1;
  const maxDemo = mode === "points" ? target * 2 : target;
  const displayName = shopName.trim() || (ar ? "كافيهك هنا" : "Your Shop");
  const slugPreview = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "your-shop";

  return (
    <main
      dir={ar ? "rtl" : "ltr"}
      className="min-h-dvh bg-[#FBF8F4] px-4 py-6 sm:px-6 md:px-10"
    >
      <div className="max-w-[1060px] mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <Link href="/" className="text-[12px] font-bold text-[#A8532A] tracking-wide">
              ← {ar ? "سيل · Seal" : "Seal · سيل"}
            </Link>
            <h1 className="font-display text-[24px] sm:text-[28px] font-bold text-[#1C1917]">
              {ar
                ? "شوف كارت محلك في 30 ثانية"
                : "See your shop's card in 30 seconds"}
            </h1>
            <p className="text-[13.5px] text-[#57534E]">
              {ar
                ? "عدّل الاسم أو اللون أو المكافأة وهتشوف المعاينة تتحدث فوراً."
                : "Edit your shop name, color, or reward and watch the preview update instantly."}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleLang}
            className="min-h-[40px] px-3.5 rounded-full bg-white border border-[#EAE4DC] text-[13px] font-semibold text-[#1C1917] cursor-pointer"
          >
            {ar ? "EN" : "عربي"}
          </button>
        </header>

        <div className="space-y-6">
          {/* Live Preview FIRST (desktop & mobile) */}
          <section className="space-y-4">
            {/* Preview Mode Tabs */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {(
                [
                  ["card", ar ? "معاينة الكارت" : "Card Preview"],
                  ["wallet", ar ? "معاينة تنبيهات المحفظة" : "Wallet Alerts Preview"],
                  ["bio", ar ? "معاينة Bio Link و QR" : "Bio Link & QR Preview"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setPreviewTab(k)}
                  className={`min-h-[40px] px-4 rounded-[12px] text-[13px] font-semibold border cursor-pointer transition-colors ${
                    previewTab === k
                      ? "bg-[#1C1917] text-white border-[#1C1917]"
                      : "bg-white text-[#57534E] border-[#EAE4DC]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {previewTab === "card" && (
              <div className="max-w-[420px] mx-auto">
                <CustomerCard
                  lang={lang}
                  shopName={displayName}
                  logoUrl={logoUrl}
                  brandColor={brandColor}
                  memberName={ar ? `${displayName} — معاينة` : `${displayName} — Preview`}
                  memberSince={ar ? "معاينة" : "Preview"}
                  stamps={mode === "stamps" ? demoCount : 0}
                  program={mode}
                  points={mode === "points" ? demoCount : 0}
                  rewardTarget={target}
                  rewardLabel={rewardLabel}
                  qrSvg={qrSvg}
                  memberCode="1234 5678"
                  shopAddress={lat && lng ? `${lat}, ${lng}` : ""}
                  shopHours=""
                />
              </div>
            )}

            {previewTab === "wallet" && (
              <div className="max-w-[390px] mx-auto rounded-[32px] p-5 bg-gradient-to-b from-[#1E293B] via-[#2B3648] to-[#0F172A] text-white shadow-xl space-y-4 border-[6px] border-[#0B1220]">
                <div className="text-center pt-2 pb-4">
                  <p className="text-[12px] text-white/70">Thu · Apple Wallet</p>
                  <p className="text-[48px] font-light leading-none tracking-tight tabular-nums">
                    19:45
                  </p>
                </div>

                {/* Nearby Lock-Screen Alert */}
                <div className="rounded-[20px] bg-white/15 backdrop-blur-md border border-white/15 p-3.5 flex items-center gap-3">
                  {logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={logoUrl}
                      alt={displayName}
                      className="w-10 h-10 rounded-[10px] object-cover bg-white shrink-0"
                    />
                  ) : (
                    <div
                      className="w-10 h-10 rounded-[10px] flex items-center justify-center font-bold text-white shrink-0"
                      style={{ backgroundColor: brandColor }}
                    >
                      {displayName.charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1 text-start">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-bold truncate">{displayName}</p>
                      <span className="text-[10.5px] text-white/60 shrink-0">
                        {ar ? "قريب منك" : "Nearby"}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-white/90 leading-snug">
                      {nearbyDefaultMessage({
                        shopName: displayName,
                        rewardLabel,
                        ready: demoCount >= target,
                        lang,
                        category,
                      })}
                    </p>
                  </div>
                </div>

                {/* Stamp Banner */}
                <div className="rounded-[20px] bg-white/15 backdrop-blur-md border border-white/15 p-3.5 flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-[10px] flex items-center justify-center font-bold text-white shrink-0 text-[18px]"
                    style={{ backgroundColor: "#1C1917" }}
                  >
                    +1
                  </div>
                  <div className="min-w-0 flex-1 text-start">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-bold truncate">{displayName}</p>
                      <span className="text-[10.5px] text-white/60 shrink-0">
                        {ar ? "الآن" : "now"}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-white/90 leading-snug">
                      {demoCount >= target
                        ? ar
                          ? `مكافأتك جاهزة في ${displayName}: ${rewardLabel}`
                          : `Reward unlocked at ${displayName}: ${rewardLabel}`
                        : ar
                          ? `اتضافلك ${mode === "points" ? "نقط" : "ختم"} في ${displayName} — فاضلك ${Math.max(0, target - demoCount)} على ${rewardLabel}`
                          : `Earned at ${displayName} — ${Math.max(0, target - demoCount)} to go for ${rewardLabel}!`}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {previewTab === "bio" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-[760px] mx-auto">
                <div className="rounded-[22px] bg-[#F7F3ED] border border-[#EAE4DC] p-4 space-y-2.5">
                  <div
                    className="rounded-[16px] p-4 text-center text-white space-y-1.5"
                    style={{ background: `linear-gradient(155deg, ${brandColor}, #1C1917)` }}
                  >
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={logoUrl}
                        alt={displayName}
                        className="mx-auto w-12 h-12 rounded-[12px] object-cover bg-white"
                      />
                    ) : (
                      <div className="mx-auto w-12 h-12 rounded-[12px] bg-white/20 flex items-center justify-center font-bold text-[18px]">
                        {displayName.charAt(0)}
                      </div>
                    )}
                    <p className="font-bold text-[16px]">{displayName}</p>
                    <p className="text-[11.5px] text-white/80 font-mono" dir="ltr">
                      /b/{slugPreview}
                    </p>
                  </div>
                  <div className="rounded-[12px] bg-white p-2.5 text-center text-[12.5px] font-bold text-[#1C1917] border border-[#EAE4DC]">
                    {ar ? `كارت الولاء — ${rewardLabel}` : `Loyalty Card — ${rewardLabel}`}
                  </div>
                  <div className="rounded-[12px] bg-white p-2.5 text-center text-[12.5px] font-semibold text-[#1C1917] border border-[#EAE4DC]">
                    {ar ? "المنيو" : "Menu"}
                  </div>
                  <div className="rounded-[12px] bg-white p-2.5 text-center text-[12.5px] font-semibold text-[#1C1917] border border-[#EAE4DC]">
                    {ar ? "واتساب" : "WhatsApp"}
                  </div>
                  <div className="rounded-[12px] bg-white p-2.5 text-center text-[12.5px] font-semibold text-[#1C1917] border border-[#EAE4DC]">
                    {ar ? "الموقع على الخريطة" : "Directions"}
                  </div>
                </div>

                <div className="rounded-[22px] bg-white border border-[#EAE4DC] p-5 text-center flex flex-col items-center justify-center space-y-3">
                  <p className="text-[12px] font-bold uppercase tracking-wider text-[#57534E]">
                    {ar ? "معاينة QR الكاشير" : "Counter QR Preview"}
                  </p>
                  <p className="font-display text-[20px] font-bold text-[#1C1917]">
                    {displayName}
                  </p>
                  <div
                    className="w-[170px] aspect-square p-2.5 border border-[#EAE4DC] rounded-[12px] [&>svg]:w-full [&>svg]:h-full [&>svg]:block"
                    dangerouslySetInnerHTML={{ __html: qrSvg }}
                  />
                  <p className="text-[11.5px] text-[#57534E]">
                    {ar ? "امسح الكود لفتح المعاينة على موبايلك" : "Scan to open this preview on a phone"}
                  </p>
                </div>
              </div>
            )}

            {/* Action / Share Bar — AFTER the card, ONE primary filled button */}
            <div className="max-w-[520px] mx-auto pt-1 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href="/login?mode=signup"
                className="min-h-[44px] px-6 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[14px] font-semibold inline-flex items-center justify-center transition-colors"
              >
                {ar ? "ابدأ التجربة المجانية" : "Start free trial"}
              </Link>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 rounded-[12px] bg-transparent border border-[#EAE4DC] hover:border-[#A8532A]/40 text-[#1C1917] text-[13.5px] font-semibold inline-flex items-center justify-center transition-colors"
              >
                {ar ? "أرسل الديمو عبر واتساب" : "Send demo on WhatsApp"}
              </a>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(shareUrl);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 1800);
                }}
                className="min-h-[44px] px-4 rounded-[12px] bg-transparent border border-[#EAE4DC] hover:border-[#A8532A]/40 text-[#1C1917] text-[13.5px] font-semibold cursor-pointer transition-colors"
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
          </section>

          {/* Controls Section BELOW the card so live updates are visible above */}
          <section className="max-w-[760px] mx-auto bg-white rounded-[22px] border border-[#EAE4DC] p-5 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Shop Name */}
              <div>
                <label className="block text-[13px] font-semibold text-[#1C1917] mb-1">
                  {ar ? "اسم المحل" : "Shop name"}
                </label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full h-[46px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px]"
                />
              </div>

              {/* Business Category */}
              <div>
                <label className="block text-[13px] font-semibold text-[#1C1917] mb-1">
                  {ar ? "نوع النشاط" : "Business category"}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BusinessCategory)}
                  className="w-full h-[46px] px-3 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13.5px]"
                >
                  {BUSINESS_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {ar ? cat.labelAr : cat.labelEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              {/* Logo Upload */}
              <div>
                <label className="block text-[13px] font-semibold text-[#1C1917] mb-1">
                  {ar ? "لوجو المحل (اختياري)" : "Shop logo (optional)"}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleLogoUpload(e.target.files?.[0] || null)}
                  className="block w-full text-[12.5px] text-[#57534E] file:me-3 file:py-2 file:px-3.5 file:rounded-[10px] file:border file:border-[#EAE4DC] file:bg-[#FBF8F4] file:text-[12.5px] file:font-semibold file:text-[#1C1917] file:cursor-pointer"
                />
              </div>

              {/* Brand Color */}
              <div className="space-y-1.5">
                <label className="block text-[13px] font-semibold text-[#1C1917]">
                  {ar ? "لون البراند" : "Brand color"}
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={c}
                      onClick={() => setBrandColor(c)}
                      className={`w-8 h-8 rounded-full cursor-pointer border-2 transition-transform ${
                        brandColor.toUpperCase() === c
                          ? "border-[#1C1917] scale-110"
                          : "border-white shadow-sm"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <input
                    type="color"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="w-9 h-9 rounded-[8px] border border-[#EAE4DC] cursor-pointer bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Mode + Target + Reward */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[12.5px] font-semibold text-[#1C1917] mb-1">
                  {ar ? "نوع الكارت" : "Card type"}
                </label>
                <select
                  value={mode}
                  onChange={(e) => {
                    const next = e.target.value === "points" ? "points" : "stamps";
                    setMode(next);
                    if (next === "points") {
                      setTarget(500);
                      setDemoCount(150);
                    } else {
                      setTarget(6);
                      setDemoCount(3);
                    }
                  }}
                  className="w-full h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13.5px]"
                >
                  <option value="stamps">{ar ? "أختام (Stamps)" : "Stamps"}</option>
                  <option value="points">{ar ? "نقاط (Points)" : "Points"}</option>
                </select>
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-[#1C1917] mb-1">
                  {ar ? "الهدف" : "Target"}
                </label>
                <input
                  type="number"
                  dir="ltr"
                  min={mode === "points" ? 20 : 2}
                  max={mode === "points" ? 10000 : 20}
                  value={target}
                  onChange={(e) =>
                    setTarget(Math.max(2, Number(e.target.value) || (mode === "points" ? 500 : 6)))
                  }
                  className="w-full h-[44px] px-3 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13.5px] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-[#1C1917] mb-1">
                  {ar ? "المكافأة" : "Reward"}
                </label>
                <input
                  type="text"
                  value={rewardLabel}
                  onChange={(e) => setRewardLabel(e.target.value)}
                  className="w-full h-[44px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px]"
                />
              </div>
            </div>

            {/* Interactive Stamp Tester */}
            <div className="pt-2 border-t border-[#EAE4DC] flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDemoCount((c) => Math.min(maxDemo, c + step))}
                className="flex-1 min-h-[42px] px-4 rounded-[12px] bg-transparent border border-[#EAE4DC] hover:border-[#A8532A]/40 text-[#A8532A] text-[13.5px] font-semibold cursor-pointer"
              >
                {ar
                  ? mode === "points"
                    ? "+50 نقطة تجريبية"
                    : "+1 ختم تجريبي"
                  : mode === "points"
                    ? "+50 test points"
                    : "+1 test stamp"}
              </button>
              <button
                type="button"
                onClick={() => setDemoCount(0)}
                className="min-h-[42px] px-4 rounded-[12px] bg-[#FBF8F4] border border-[#EAE4DC] text-[13px] font-semibold text-[#1C1917] cursor-pointer"
              >
                {ar ? "تصفير" : "Reset"}
              </button>
            </div>

            {/* Optional Google Maps auto-fill */}
            <div className="rounded-[14px] bg-[#FBF8F4] border border-[#EAE4DC] p-3.5 space-y-2">
              <label className="block text-[13px] font-semibold text-[#57534E]">
                {ar
                  ? "اختياري — الصق رابط Google Maps للمحل وهنسحب الاسم والصورة والمواعيد"
                  : "Optional - paste your shop's Maps link and we fill the name, photo and hours"}
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  dir="ltr"
                  value={mapsUrl}
                  onChange={(e) => setMapsUrl(e.target.value)}
                  placeholder="https://maps.app.goo.gl/..."
                  className="flex-1 min-w-0 h-[44px] px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px]"
                />
                <button
                  type="button"
                  disabled={mapsBusy || !mapsUrl.trim()}
                  onClick={() => void handleResolveMaps()}
                  className="shrink-0 h-[44px] px-4 rounded-[10px] bg-white border border-[#EAE4DC] hover:border-[#A8532A]/40 text-[#1C1917] text-[13px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {mapsBusy ? "…" : ar ? "اسحب" : "Fetch"}
                </button>
              </div>
              {mapsStatus && (
                <p
                  className={`text-[12px] font-medium ${
                    mapsStatus.ok ? "text-[#1F7A4D]" : "text-[#C0362C]"
                  }`}
                >
                  {mapsStatus.text}
                </p>
              )}
              {lat && lng && (
                <p className="text-[11.5px] text-[#57534E] tabular-nums" dir="ltr">
                  {lat}, {lng}
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
