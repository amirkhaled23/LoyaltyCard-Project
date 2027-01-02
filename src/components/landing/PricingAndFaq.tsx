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
    <section id="pricing" className="py-16 md:py-[88px] bg-[#F7F3EF]">
      <div className="max-w-[1152px] mx-auto px-5 md:px-8">
        <div data-reveal className="text-center max-w-[672px] mx-auto mb-10">
          <p className="eyebrow mb-2">
            {t.eyebrow}
          </p>
          <h2 className="font-display text-[30px] md:text-[40px] font-bold tracking-[-0.025em] leading-[1.1] text-[#24211F]">
            {t.title}
          </h2>
          <p className="mt-2.5 max-w-[576px] mx-auto text-[16px] leading-[26px] text-[#5C554E]">
            {t.subtitle}
          </p>

          {/* Toggle */}
          <div className="mt-6 inline-flex items-center p-1 rounded-[12px] bg-white border border-[#E7DFD6]">
            <button
              type="button"
              onClick={() => setBilling("monthly")}
              aria-pressed={!isYearly}
              className={`h-10 px-5 rounded-[12px] text-[14px] font-semibold transition-colors cursor-pointer ${
                !isYearly ? "bg-[#24211F] text-white" : "text-[#5C554E] hover:text-[#24211F]"
              }`}
            >
              {t.monthlyLabel}
            </button>
            <button
              type="button"
              onClick={() => setBilling("yearly")}
              aria-pressed={isYearly}
              className={`h-10 px-5 rounded-[12px] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                isYearly ? "bg-[#24211F] text-white" : "text-[#5C554E] hover:text-[#24211F]"
              }`}
            >
              <span>{t.yearlyLabel}</span>
              <span
                className={`h-8 px-2.5 rounded-full text-[13px] font-medium inline-flex items-center ${
                  isYearly
                    ? "bg-[#A8532A] text-white"
                    : "bg-[#F7F3EF] text-[#A8532A] border border-[#E7DFD6]"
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
          <div className="p-5 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-5">
              {/* Numeral Hierarchy: 14px currency, 48px price, 14px period under it */}
              <div className="space-y-1">
                <p className="text-[14px] leading-[22px] font-semibold text-[#5C554E]">
                  {lang === "ar" ? "ج.م" : "EGP"}
                </p>
                <p className="font-display text-[48px] leading-none font-bold tracking-[-0.03em] text-[#24211F] tabular-nums">
                  {isYearly ? "3,990" : "399"}
                </p>
                <p className="text-[14px] leading-[22px] font-medium text-[#5C554E]">
                  {isYearly
                    ? lang === "ar"
                      ? "سنوياً"
                      : "per year"
                    : lang === "ar"
                      ? "شهرياً"
                      : "per month"}
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <Link
                  href="/login?mode=signup"
                  className="w-full h-11 md:h-12 px-6 inline-flex items-center justify-center rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold shadow-[0_4px_14px_rgba(168,83,42,0.22)] transition-colors"
                >
                  {t.ctaPrimary}
                </Link>
                <Link
                  href="/pricing"
                  className="w-full h-11 md:h-12 px-6 inline-flex items-center justify-center rounded-[12px] border border-[#E7DFD6] bg-transparent hover:border-[#A8532A]/40 text-[#24211F] text-[15px] font-semibold transition-colors"
                >
                  {t.ctaSecondary}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <p className="eyebrow text-[#5C554E]">
                {t.includedTitle}
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                {PLAN_FEATURES.map((feat) => (
                  <li key={feat.key} className="flex items-start gap-2.5 text-[15px] leading-[24px] text-[#24211F]">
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

        {/* One cancel line under the card */}
        <p className="mt-4 text-center text-[14px] leading-[22px] text-[#5C554E]">
          {isYearly ? t.yearlyBreakdown : t.monthlyNote} {t.billingNote}
        </p>
      </div>
    </section>
  );
}

export function FaqSection() {
  const { lang } = useLanguage();
  const t = landingCopy[lang].faq;
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="py-16 md:py-[88px] bg-white border-t border-[#E7DFD6]">
      <div className="max-w-[1152px] mx-auto px-5 md:px-8">
        <div data-reveal className="text-center max-w-[672px] mx-auto mb-10">
          <p className="eyebrow mb-2">
            {t.eyebrow}
          </p>
          <h2 className="font-display text-[30px] md:text-[40px] font-bold tracking-[-0.025em] leading-[1.1] text-[#24211F]">
            {t.title}
          </h2>
          <p className="mt-2.5 max-w-[576px] mx-auto text-[16px] leading-[26px] text-[#5C554E]">
            {t.subtitle}
          </p>
        </div>

        <div
          data-reveal
          className="max-w-[760px] mx-auto rounded-[24px] border border-[#E7DFD6] divide-y divide-[#E7DFD6] overflow-hidden bg-white"
        >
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
                  className="w-full min-h-[56px] px-5 md:px-6 py-4 flex items-center justify-between gap-4 text-start hover:bg-[#F7F3EF]/60 transition-colors cursor-pointer"
                >
                  <span className="text-[16px] leading-[26px] font-semibold text-[#24211F]">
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
                    <p className="px-5 md:px-6 pb-5 text-[14px] leading-[22px] text-[#5C554E]">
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
            className="inline-flex items-center gap-1.5 text-[14px] leading-[22px] font-semibold text-[#A8532A] hover:text-[#934621] transition-colors"
          >
            {t.moreLink}
            <span aria-hidden="true">{lang === "ar" ? "←" : "→"}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
