"use client";

import { useState } from "react";
import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { PLANS } from "@/lib/plans";

const copy = {
  en: {
    badge: "14-day free trial, no card required",
    title: "Simple pricing in EGP",
    perMonth: "per month",
    perYear: "per year",
    trialPeriod: "for 14 days",
    trialAfter: "then 399 EGP / month",
    currency: "EGP",
    selected: "Selected",
  },
  ar: {
    badge: "تجربة 14 يوم مجانًا، من غير كارت",
    title: "باقات واضحة بالجنيه المصري",
    perMonth: "في الشهر",
    perYear: "في السنة",
    trialPeriod: "لمدة 14 يوم",
    trialAfter: "بعدها 399 ج.م / شهريًا",
    currency: "ج.م",
    selected: "مختارة",
  },
} as const;

export default function PricingPage() {
  const { lang } = useLanguage();
  const t = copy[lang];
  const [selected, setSelected] = useState<string>("trial");

  return (
    <div className="min-h-dvh bg-[#FBF8F4] text-[#1C1917]">
      <header className="sticky top-0 z-20 bg-[#FBF8F4] border-b border-[#EAE4DC]">
        <div className="max-w-5xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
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
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 md:px-8 pt-10 md:pt-14 pb-14 space-y-10">
        <div className="max-w-2xl space-y-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#A8532A]/10 text-[#A8532A] text-[13px] font-semibold">
            {t.badge}
          </span>
          <h1 className="font-display text-[32px] font-bold leading-[1.35] pb-1">
            {t.title}
          </h1>
        </div>

        <div
          role="radiogroup"
          aria-label={t.title}
          className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch"
        >
          {PLANS.map((p) => {
            const name = lang === "ar" ? p.nameAr : p.nameEn;
            const badge = lang === "ar" ? p.badgeAr : p.badgeEn;
            const desc = lang === "ar" ? p.descAr : p.descEn;
            const features = lang === "ar" ? p.featuresAr : p.featuresEn;
            const cta = lang === "ar" ? p.ctaAr : p.ctaEn;
            const price = lang === "ar" ? p.priceLabelAr : p.priceLabelEn;
            const isSelected = selected === p.id;
            const period =
              p.id === "trial"
                ? t.trialPeriod
                : p.id === "yearly"
                ? t.perYear
                : t.perMonth;

            return (
              <div
                key={p.id}
                role="radio"
                aria-checked={isSelected}
                tabIndex={0}
                onClick={() => setSelected(p.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(p.id);
                    return;
                  }
                  const step =
                    e.key === "ArrowRight" || e.key === "ArrowDown"
                      ? 1
                      : e.key === "ArrowLeft" || e.key === "ArrowUp"
                      ? -1
                      : 0;
                  if (!step) return;
                  e.preventDefault();
                  const index = PLANS.findIndex((plan) => plan.id === p.id);
                  const next =
                    PLANS[(index + step + PLANS.length) % PLANS.length];
                  setSelected(next.id);
                  const el = document.getElementById(`plan-${next.id}`);
                  el?.focus();
                }}
                id={`plan-${p.id}`}
                className={`relative cursor-pointer bg-white rounded-[22px] p-6 flex flex-col justify-between transition-all duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A8532A] ${
                  isSelected
                    ? "border-2 border-[#A8532A] shadow-[0_8px_24px_rgba(168,83,42,0.16)]"
                    : "border border-[#EAE4DC] hover:border-[#A8532A]/40"
                }`}
              >
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute top-4 end-4 w-6 h-6 rounded-full bg-[#A8532A] text-white flex items-center justify-center text-[13px] font-bold"
                  >
                    ✓
                  </span>
                )}

                <div>
                  <div className="flex items-start justify-between gap-3 pe-8">
                    <h2 className="font-display text-[24px] font-bold leading-[1.15]">
                      {name}
                    </h2>
                    <div className="text-end shrink-0">
                      <p className="font-display text-[17px] font-bold leading-none tabular-nums">
                        {p.priceEgp}{" "}
                        <span className="text-[11px] font-semibold">{t.currency}</span>
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-[#57534E]">
                        {period}
                      </p>
                      {p.id === "trial" && (
                        <p className="mt-0.5 text-[11px] font-medium text-[#57534E]">
                          {t.trialAfter}
                        </p>
                      )}
                    </div>
                  </div>
                  {badge && (
                    <p className="mt-2 text-[12px] font-semibold text-[#A8532A]">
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
                    href={p.id === "trial" ? "/login" : `/login?plan=${p.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className={`w-full h-[48px] rounded-[12px] inline-flex items-center justify-center text-[15px] font-semibold ${
                      isSelected
                        ? "bg-[#A8532A] text-white"
                        : "bg-[#FBF8F4] text-[#1C1917] border border-[#EAE4DC]"
                    }`}
                  >
                    {cta}
                  </Link>
                  <p className="text-center text-[12px] font-medium text-[#57534E]">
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
