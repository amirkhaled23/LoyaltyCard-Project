"use client";

import { useState } from "react";
import Link from "next/link";
import { logoRadius, parseLogoShape } from "@/lib/logo-shape";
import {
  cleanWhatsappDigits,
  type ShopBranch,
  type ShopGrowthConfig,
} from "@/lib/shop-extras";

export function BioLinkClient({
  shop,
  growth,
  branches,
  unit,
  target,
  initialLang = "ar",
}: {
  shop: {
    name: string;
    slug: string;
    brand_color: string;
    logo_url: string | null;
    logo_shape?: string | null;
    reward_label: string;
    hours?: string | null;
    address?: string | null;
  };
  growth: ShopGrowthConfig;
  branches: ShopBranch[];
  unit: "stamps" | "points";
  target: number;
  initialLang?: "ar" | "en";
}) {
  const [lang, setLang] = useState<"ar" | "en">(initialLang);
  const ar = lang === "ar";
  const brand = /^#[0-9a-fA-F]{6}$/.test(shop.brand_color || "")
    ? shop.brand_color
    : "#A8532A";
  const waDigits = cleanWhatsappDigits(growth.shopPhone);
  const radius = logoRadius(parseLogoShape(shop.logo_shape), 72);
  const initial = (shop.name || "?").trim().charAt(0);

  const rewardSub = ar
    ? unit === "points"
      ? `اجمع ${target} نقطة وخد: ${shop.reward_label}`
      : `اجمع ${target} أختام وخد: ${shop.reward_label}`
    : unit === "points"
      ? `Collect ${target} points & get: ${shop.reward_label}`
      : `Collect ${target} stamps & get: ${shop.reward_label}`;

  return (
    <main
      dir={ar ? "rtl" : "ltr"}
      className="min-h-dvh px-4 py-8 flex flex-col items-center"
      style={{ background: "#F7F3ED" }}
    >
      <div className="w-full max-w-[440px] space-y-4">
        {/* Language Toggle */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === "ar" ? "en" : "ar"))}
            className="min-h-[36px] px-3 rounded-full bg-white border border-[#EAE4DC] text-[12px] font-semibold text-[#1C1917] cursor-pointer hover:bg-[#FBF8F4]"
          >
            {ar ? "EN" : "عربي"}
          </button>
        </div>

        {/* Branded Hero Header */}
        <section
          className="rounded-[26px] overflow-hidden shadow-[0_12px_36px_rgba(28,25,23,0.1)]"
          style={{
            background: `linear-gradient(155deg, ${brand} 0%, #1C1917 100%)`,
            color: "#FFFFFF",
          }}
        >
          <div className="p-6 text-center space-y-3">
            {shop.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={shop.logo_url}
                alt={shop.name}
                className="mx-auto w-[72px] h-[72px] object-cover bg-white border-2 border-white/80 shadow-md"
                style={{ borderRadius: radius }}
              />
            ) : (
              <div
                className="mx-auto w-[72px] h-[72px] flex items-center justify-center bg-white/18 border border-white/30 text-[28px] font-display font-bold shadow-md"
                style={{ borderRadius: radius }}
              >
                {initial}
              </div>
            )}

            <div className="space-y-1">
              <h1 className="font-display text-[24px] font-bold leading-tight">
                {shop.name}
              </h1>
              {shop.hours && (
                <p className="text-[12.5px] text-white/85" dir="auto">
                  🕐 {shop.hours}
                </p>
              )}
              {shop.address && (
                <p className="text-[12.5px] text-white/80" dir="auto">
                  📍 {shop.address}
                </p>
              )}
            </div>

            <Link
              href={`/j/${shop.slug}`}
              className="mt-2 block w-full rounded-[16px] bg-white text-[#1C1917] p-4 shadow-md hover:scale-[1.01] active:scale-[0.99] transition-transform"
            >
              <span className="block text-[15.5px] font-bold">
                {ar ? "🎁 احصل على كارت الولاء الرقمي" : "🎁 Join our Digital Loyalty Card"}
              </span>
              <span className="block mt-0.5 text-[12.5px] font-medium text-[#57534E]">
                {rewardSub}
              </span>
            </Link>
          </div>
        </section>

        {/* Action Links */}
        <div className="space-y-2.5">
          {growth.menuUrl && (
            <a
              href={growth.menuUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 w-full min-h-[56px] px-5 rounded-[16px] bg-white border border-[#EAE4DC] text-[#1C1917] font-semibold text-[15px] hover:border-[#A8532A]/40 transition-colors shadow-[0_2px_8px_rgba(28,25,23,0.03)]"
            >
              <span>{ar ? "📖 المنيو" : "📖 View Menu"}</span>
              <span className="text-[#A8532A] text-[14px]">{ar ? "←" : "→"}</span>
            </a>
          )}

          {waDigits && (
            <a
              href={`https://wa.me/${waDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 w-full min-h-[56px] px-5 rounded-[16px] bg-[#1F7A4D] hover:bg-[#19653F] text-white font-semibold text-[15px] transition-colors shadow-[0_2px_8px_rgba(31,122,77,0.18)]"
            >
              <span>{ar ? "💬 تواصل معنا على واتساب" : "💬 Chat on WhatsApp"}</span>
              <span className="text-white/90 text-[14px]">{ar ? "←" : "→"}</span>
            </a>
          )}

          {growth.instagramUrl && (
            <a
              href={growth.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 w-full min-h-[56px] px-5 rounded-[16px] bg-white border border-[#EAE4DC] text-[#1C1917] font-semibold text-[15px] hover:border-[#A8532A]/40 transition-colors shadow-[0_2px_8px_rgba(28,25,23,0.03)]"
            >
              <span>{ar ? "📸 إنستجرام / الموقع" : "📸 Instagram / Website"}</span>
              <span className="text-[#A8532A] text-[14px]">{ar ? "←" : "→"}</span>
            </a>
          )}

          {growth.googleReviewUrl && (
            <a
              href={growth.googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 w-full min-h-[56px] px-5 rounded-[16px] bg-white border border-[#EAE4DC] text-[#1C1917] font-semibold text-[15px] hover:border-[#A8532A]/40 transition-colors shadow-[0_2px_8px_rgba(28,25,23,0.03)]"
            >
              <span>{ar ? "⭐ قيّمنا على خرائط جوجل" : "⭐ Rate us on Google Maps"}</span>
              <span className="text-[#A8532A] text-[14px]">{ar ? "←" : "→"}</span>
            </a>
          )}
        </div>

        {/* Branches on Google Maps */}
        {branches.length > 0 && (
          <section className="rounded-[20px] bg-white border border-[#EAE4DC] p-4 space-y-2.5">
            <h2 className="text-[13px] font-bold text-[#57534E] uppercase tracking-[0.06em]">
              {ar ? "فروعنا على الخريطة 📍" : "Our Branches 📍"}
            </h2>
            <div className="space-y-2">
              {branches.map((b) => (
                <a
                  key={b.id}
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${b.latitude},${b.longitude}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 min-h-[48px] px-3.5 py-2.5 rounded-[12px] bg-[#FBF8F4] border border-[#EAE4DC] hover:border-[#A8532A]/40 transition-colors"
                >
                  <span className="text-[14px] font-semibold text-[#1C1917] truncate">
                    {b.name}
                  </span>
                  <span className="shrink-0 text-[12px] font-semibold text-[#A8532A]">
                    {ar ? "افتح الخريطة" : "Directions"}
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        <footer className="pt-3 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#57534E] hover:text-[#1C1917]"
          >
            {ar ? "مدعوم من سيل · Seal" : "Powered by Seal · سيل"}
          </Link>
        </footer>
      </div>
    </main>
  );
}
