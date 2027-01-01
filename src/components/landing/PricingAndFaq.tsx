"use client";

import { useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { PLAN_FEATURES } from "@/lib/plans";
import { BidiText } from "@/components/BidiText";
import { landingCopy } from "./copy";

export function PricingSection() {
  const { lang } = useLanguage();
  const t = landingCopy[lang].pricing;
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const isYearly = billing === "yearly";

  return (
    <section id="pricing" className="py-16 md:py-24 bg-[#F7F3EF]">
      <div className="max-w-5xl mx-auto px-5 md:px-8">
        <div data-reveal className="text-center max-w-2xl mx-auto mb-10">
          <p className="eyebrow text-[12px] font-bold uppercase tracking-[0.14em] text-[#A8532A] mb-2.5">
            {t.eyebrow}
          </p>
          <h2 className="font-display text-[30px] md:text-[42px] font-bold tracking-[-0.025em] leading-[1.12] text-[#24211F]">
            {t.title}
          </h2>
          <p className="mt-3.5 text-[16px] md:text-[17.5px] text-[#5C554E] leading-[1.6]">
            {t.subtitle}
          </p>

          {/* Toggle */}
          <div className="mt-7 inline-flex items-center p-1 rounded-[14px] bg-white border border-[#E7DFD6]">
            <button
              type="button"
              onClick={() => setBilling("monthly")}
              aria-pressed={!isYearly}
              className={`min-h-[42px] px-5 rounded-[10px] text-[14px] font-semibold transition-colors cursor-pointer ${
                !isYearly ? "bg-[#24211F] text-white" : "text-[#5C554E] hover:text-[#24211F]"
              }`}
            >
              {t.monthlyLabel}
            </button>
            <button
              type="button"
              onClick={() => setBilling("yearly")}
              aria-pressed={isYearly}
              className={`min-h-[42px] px-5 rounded-[10px] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                isYearly ? "bg-[#24211F] text-white" : "text-[#5C554E] hover:text-[#24211F]"
              }`}
            >
              <span>{t.yearlyLabel}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  isYearly
                    ? "bg-[#A8532A] text-white"
                    : "bg-[#FDF7F2] text-[#A8532A] border border-[#D9B99F]/70"
                }`}
              >
                {t.yearlyBadge}
              </span>
            </button>
          </div>
        </div>

        {/* Single Honest Plan Card */}
        <div
          data-reveal
          className="rounded-[24px] border border-[#E7DFD6] bg-white overflow-hidden shadow-[0_14px_34px_rgba(36,33,31,0.05)]"
        >
          <div className="bg-[#FDF7F2] border-b border-[#E7DFD6] px-6 py-3.5 text-center text-[13.5px] font-semibold text-[#8B411F]">
            {t.trialBanner}
          </div>

          <div className="p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-1.5">
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <span className="font-display text-[48px] font-bold tracking-[-0.03em] text-[#24211F] tabular-nums leading-none">
                    {isYearly ? "3,990" : "399"}
                  </span>
                  <span className="text-[16px] font-semibold text-[#5C554E]">
                    {isYearly ? t.perYear : t.perMonth}
                  </span>
                </div>
                <p className="text-[14px] text-[#5C554E] leading-relaxed">
                  {isYearly ? t.yearlyBreakdown : t.monthlyNote}
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                <Link
                  href="/login?mode=signup"
                  className="w-full h-[52px] inline-flex items-center justify-center rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15.5px] font-semibold shadow-[0_4px_14px_rgba(168,83,42,0.22)] transition-colors"
                >
                  {t.ctaPrimary}
                </Link>
                <Link
                  href="/pricing"
                  className="w-full h-[46px] inline-flex items-center justify-center rounded-[12px] border border-[#E7DFD6] bg-[#F7F3EF] hover:border-[#A8532A]/40 text-[#24211F] text-[14px] font-semibold transition-colors"
                >
                  {t.ctaSecondary}
                </Link>
              </div>

              <p className="text-[12.5px] text-[#5C554E] leading-relaxed">
                {t.billingNote}
              </p>
            </div>

            <div className="lg:col-span-7 lg:border-s lg:border-[#E7DFD6] lg:ps-10 space-y-4">
              <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#5C554E]">
                {t.includedTitle}
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {PLAN_FEATURES.map((feat) => (
                  <li key={feat.key} className="flex items-start gap-2.5 text-[14px] text-[#24211F] leading-snug">
                    <span className="w-5 h-5 rounded-full bg-[#A8532A]/12 text-[#A8532A] inline-flex items-center justify-center shrink-0 mt-0.5">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                    <BidiText text={lang === "ar" ? feat.labelAr : feat.labelEn} lang={lang} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function FaqSection() {
  const { lang } = useLanguage();
  const t = landingCopy[lang].faq;
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="py-16 md:py-24 bg-white border-t border-[#E7DFD6]">
      <div className="max-w-4xl mx-auto px-5 md:px-8">
        <div data-reveal className="text-center max-w-2xl mx-auto mb-12">
          <p className="eyebrow text-[12px] font-bold uppercase tracking-[0.14em] text-[#A8532A] mb-2.5">
            {t.eyebrow}
          </p>
          <h2 className="font-display text-[30px] md:text-[42px] font-bold tracking-[-0.025em] leading-[1.12] text-[#24211F]">
            {t.title}
          </h2>
          <p className="mt-3.5 text-[16px] md:text-[17.5px] text-[#5C554E] leading-[1.6]">
            {t.subtitle}
          </p>
        </div>

        <div data-reveal className="rounded-[20px] border border-[#E7DFD6] divide-y divide-[#E7DFD6] overflow-hidden bg-[#F7F3EF]/40">
          {t.items.map((item, idx) => {
            const isOpen = openIdx === idx;
            const panelId = `faq-panel-${idx}`;
            const triggerId = `faq-trigger-${idx}`;
            return (
              <div key={item.q} className="bg-white">
                <button
                  id={triggerId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full px-6 py-5 flex items-center justify-between gap-4 text-start hover:bg-[#FAF7F3] transition-colors cursor-pointer"
                >
                  <span className="text-[15.5px] sm:text-[16.5px] font-semibold text-[#24211F] leading-snug">
                    <BidiText text={item.q} lang={lang} />
                  </span>
                  <span
                    aria-hidden="true"
                    className={`w-7 h-7 rounded-full border border-[#E7DFD6] inline-flex items-center justify-center shrink-0 text-[#5C554E] transition-transform duration-200 ${
                      isOpen ? "rotate-45 bg-[#24211F] text-white border-[#24211F]" : ""
                    }`}
                  >
                    +
                  </span>
                </button>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  className="accordion-panel"
                  data-open={isOpen ? "true" : "false"}
                >
                  <div>
                    <p className="px-6 pb-5 text-[15px] text-[#5C554E] leading-[1.65]">
                      <BidiText text={item.a} lang={lang} />
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/faq"
            className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#A8532A] hover:text-[#934621] transition-colors"
          >
            {t.moreLink}
            <span aria-hidden="true">{lang === "ar" ? "←" : "→"}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
