"use client";

import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { PLANS } from "@/lib/plans";

export default function PricingPage() {
  const { lang } = useLanguage();

  return (
    <div className="min-h-dvh bg-[#FBF8F4] text-[#1C1917]">
      <header className="max-w-5xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between border-b border-[#EAE4DC]">
        <Link href="/" className="font-display text-[20px] font-bold">
          {lang === "ar" ? "ستامب" : "Stamp"}
        </Link>
        <div className="flex items-center gap-3">
          <LanguageToggle />
          <Link
            href="/login"
            className="h-9 px-4 inline-flex items-center rounded-full bg-[#A8532A] text-white text-[13px] font-semibold"
          >
            {lang === "ar" ? "دخول" : "Sign in"}
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 md:px-8 py-12 space-y-10">
        <div className="max-w-2xl space-y-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#A8532A]/10 text-[#A8532A] text-[13px] font-semibold">
            {lang === "ar"
              ? "تجربة 14 يوم مجانًا، من غير كارت"
              : "14-day free trial, no card required"}
          </span>
          <h1 className="font-display text-[32px] font-bold">
            {lang === "ar"
              ? "باقات واضحة بالجنيه المصري"
              : "Simple pricing in EGP"}
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PLANS.map((p) => {
            const name = lang === "ar" ? p.nameAr : p.nameEn;
            const badge = lang === "ar" ? p.badgeAr : p.badgeEn;
            const desc = lang === "ar" ? p.descAr : p.descEn;
            const features = lang === "ar" ? p.featuresAr : p.featuresEn;
            const cta = lang === "ar" ? p.ctaAr : p.ctaEn;
            const price = lang === "ar" ? p.priceLabelAr : p.priceLabelEn;

            return (
              <div
                key={p.id}
                className={`bg-white rounded-[22px] p-6 border flex flex-col justify-between ${
                  p.highlight ? "border-[#A8532A] shadow-md" : "border-[#EAE4DC]"
                }`}
              >
                <div>
                  <h2 className="font-display text-[20px] font-bold">{name}</h2>
                  {badge && (
                    <p className="mt-1 text-[12px] font-semibold text-[#A8532A]">
                      {badge}
                    </p>
                  )}
                  <p className="mt-2 text-[14px] text-[#57534E]">{desc}</p>
                  <ul className="mt-5 space-y-2.5 text-[14px]">
                    {features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <span className="text-[#A8532A] font-bold">✓</span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 space-y-2.5">
                  <Link
                    href="/login"
                    className={`w-full h-[48px] rounded-[12px] inline-flex items-center justify-center text-[15px] font-semibold ${
                      p.highlight
                        ? "bg-[#A8532A] text-white"
                        : "bg-[#FBF8F4] text-[#1C1917] border border-[#EAE4DC]"
                    }`}
                  >
                    {cta}
                  </Link>
                  <p className="text-center text-[13px] font-medium text-[#57534E]">
                    {price}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
