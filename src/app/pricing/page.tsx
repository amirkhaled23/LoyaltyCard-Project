"use client";

import { useState } from "react";
import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { PLANS } from "@/lib/plans";
import { PlanCard } from "@/components/PlanCard";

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
    featureListLabel: "What you get",
    included: "Included",
    notIncluded: "Not included",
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
    featureListLabel: "اللي بتاخده",
    included: "متاحة",
    notIncluded: "غير متاحة",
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
            {lang === "ar" ? "سيل" : "Seal"}
          </Link>
          <div className="flex items-center gap-3">
            <LanguageToggle />
            <Link
              href="/login"
              className="h-11 px-4 inline-flex items-center rounded-full bg-[#A8532A] hover:bg-[#934621] text-white text-[13px] font-semibold transition-colors"
            >
              {lang === "ar" ? "دخول" : "Sign in"}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 md:px-8 pt-10 md:pt-14 pb-14 space-y-10">
        <div className="max-w-2xl space-y-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#A8532A]/10 text-[#8B411F] text-[13px] font-semibold">
            {t.badge}
          </span>
          <h1 className="font-display text-[32px] font-bold leading-[1.35] pb-1">
            {t.title}
          </h1>
          <h2 className="sr-only">
            {lang === "ar" ? "مقارنة الباقات" : "Compare plans"}
          </h2>
        </div>

        <div
          role="radiogroup"
          aria-label={t.title}
          className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch"
        >
          {PLANS.map((p) => {
            const isSelected = selected === p.id;
            return (
              <PlanCard
                key={p.id}
                id={`plan-${p.id}`}
                plan={p}
                lang={lang}
                selectable
                selected={isSelected}
                onSelect={() => setSelected(p.id)}
                onKeyDown={(e) => {
                  const step =
                    e.key === "ArrowRight" || e.key === "ArrowDown"
                      ? 1
                      : e.key === "ArrowLeft" || e.key === "ArrowUp"
                      ? -1
                      : 0;
                  if (!step) return;
                  e.preventDefault();
                  const index = PLANS.findIndex((plan) => plan.id === p.id);
                  const next = PLANS[(index + step + PLANS.length) % PLANS.length];
                  setSelected(next.id);
                  const el = document.getElementById(`plan-${next.id}`);
                  el?.focus();
                }}
                ctaHref={
                  p.id === "trial"
                    ? "/login?mode=signup"
                    : `/login?mode=signup&plan=${p.id}`
                }
              />
            );
          })}
        </div>
      </main>
    </div>
  );
}
