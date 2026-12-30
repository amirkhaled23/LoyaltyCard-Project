"use client";

import { useState } from "react";
import Link from "next/link";
import { PLAN_FEATURES, PLANS, type PlanSpec } from "@/lib/plans";

/**
 * One billing-choice radio card. Every plan includes the exact same product, so
 * this card deliberately shows only its name, its price, its billing period, and
 * one short line explaining how billing works.
 */
export function PlanCard({
  plan,
  lang,
  selected = false,
  onSelect,
  onKeyDown,
  id,
}: {
  plan: PlanSpec;
  lang: "en" | "ar";
  selected?: boolean;
  onSelect?: () => void;
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
  id?: string;
}) {
  const name = lang === "ar" ? plan.nameAr : plan.nameEn;
  const badge = lang === "ar" ? plan.badgeAr : plan.badgeEn;
  const desc = lang === "ar" ? plan.descAr : plan.descEn;
  const currency = lang === "ar" ? "ج.م" : "EGP";
  const selectedLabel = lang === "ar" ? "مختارة" : "Selected";
  const period =
    plan.id === "trial"
      ? lang === "ar"
        ? "لمدة 14 يوم"
        : "for 14 days"
      : plan.id === "yearly"
        ? lang === "ar"
          ? "في السنة"
          : "per year"
        : lang === "ar"
          ? "في الشهر"
          : "per month";
  const formattedPrice = plan.priceEgp.toLocaleString("en-US");

  return (
    <div
      id={id}
      role="radio"
      aria-checked={selected}
      tabIndex={0}
      onClick={() => onSelect?.()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect?.();
          return;
        }
        onKeyDown?.(e);
      }}
      className={`relative rounded-[20px] p-5 md:p-6 flex flex-col justify-between cursor-pointer transition-all duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A8532A] ${
        selected
          ? "border-2 border-[#A8532A] ring-2 ring-[#A8532A]/20 bg-[#FDF7F2] shadow-[0_10px_28px_rgba(168,83,42,0.14)]"
          : "border border-[#EAE4DC] bg-white hover:border-[#A8532A]/45 shadow-[0_1px_2px_rgba(28,25,23,0.04)]"
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-[19px] md:text-[20px] font-bold leading-[1.25] text-[#1C1917]">
              {name}
            </h3>
            {badge && (
              <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full bg-[#A8532A]/12 text-[#8B411F] text-[12px] font-semibold">
                {badge}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 pt-0.5">
            {selected && (
              <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-[#A8532A] text-white text-[11px] font-semibold">
                {selectedLabel}
              </span>
            )}
            <span
              aria-hidden="true"
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[13px] font-bold transition-colors ${
                selected
                  ? "bg-[#A8532A] text-white"
                  : "border-2 border-[#D6CFC7] bg-white"
              }`}
            >
              {selected ? "✓" : ""}
            </span>
          </div>
        </div>

        <div className="mt-5">
          {plan.id === "trial" ? (
            <p className="font-display text-[36px] font-bold leading-none text-[#1C1917]">
              {lang === "ar" ? "مجاني" : "Free"}
            </p>
          ) : (
            <div className="flex items-baseline gap-1.5">
              <p className="font-display text-[36px] font-bold leading-none tabular-nums text-[#1C1917]">
                {formattedPrice}
              </p>
              <span className="text-[14px] font-semibold text-[#57534E]">
                {currency}
              </span>
            </div>
          )}
          <p className="mt-1.5 text-[13px] font-medium text-[#57534E]">
            {period}
          </p>
        </div>
      </div>

      <p className="mt-4 pt-4 border-t border-[#EAE4DC]/80 text-[13.5px] leading-[1.55] text-[#57534E]">
        {desc}
      </p>
    </div>
  );
}

const selectorCopy = {
  en: {
    groupLabel: "Choose how you want to pay",
    sharedTitle: "Included in every plan",
    sharedSubtitle:
      "Every plan includes the exact same features. The only difference is how you pay.",
    summary: {
      trial: "14-day free trial — Free for 14 days, then 399 EGP / month.",
      monthly: "Monthly — 399 EGP billed every month.",
      yearly: "Yearly — 3,990 EGP billed once a year (save 798 EGP).",
    },
    selectedTag: "Your choice",
  },
  ar: {
    groupLabel: "اختار طريقة الدفع",
    sharedTitle: "متاح في كل الاختيارات",
    sharedSubtitle:
      "كل الاختيارات فيها نفس المميزات بالظبط. الفرق الوحيد هو طريقة الدفع.",
    summary: {
      trial: "تجربة 14 يوم مجانًا — من غير رسوم، وبعدها 399 ج.م في الشهر.",
      monthly: "شهريًا — 399 ج.م بتتدفع كل شهر.",
      yearly: "سنويًا — 3,990 ج.م بتتدفع مرة واحدة في السنة (وفّر 798 ج.م).",
    },
    selectedTag: "اختيارك",
  },
} as const;

export function PricingBillingSelector({ lang }: { lang: "en" | "ar" }) {
  const [selected, setSelected] = useState<PlanSpec["id"]>("trial");
  const t = selectorCopy[lang];
  const activePlan = PLANS.find((p) => p.id === selected) ?? PLANS[0];
  const ctaHref =
    activePlan.id === "trial"
      ? "/login?mode=signup"
      : `/login?mode=signup&plan=${activePlan.id}`;
  const ctaLabel = lang === "ar" ? activePlan.ctaAr : activePlan.ctaEn;

  return (
    <div className="space-y-6">
      <div
        role="radiogroup"
        aria-label={t.groupLabel}
        className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 items-stretch"
      >
        {PLANS.map((plan) => (
          <PlanCard
            key={plan.id}
            id={`plan-${plan.id}`}
            plan={plan}
            lang={lang}
            selected={selected === plan.id}
            onSelect={() => setSelected(plan.id)}
            onKeyDown={(e) => {
              const step =
                e.key === "ArrowRight" || e.key === "ArrowDown"
                  ? 1
                  : e.key === "ArrowLeft" || e.key === "ArrowUp"
                    ? -1
                    : 0;
              if (!step) return;
              e.preventDefault();
              const index = PLANS.findIndex((item) => item.id === plan.id);
              const next = PLANS[(index + step + PLANS.length) % PLANS.length];
              setSelected(next.id);
              document.getElementById(`plan-${next.id}`)?.focus();
            }}
          />
        ))}
      </div>

      {/* Single clear action bar showing the chosen billing option + next step */}
      <div className="rounded-[20px] border border-[#EAE4DC] bg-white p-5 md:p-6 shadow-[0_2px_10px_rgba(28,25,23,0.04)] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-[#A8532A]">
            {t.selectedTag}
          </p>
          <p className="text-[15px] md:text-[16px] font-semibold text-[#1C1917] leading-[1.45]">
            {t.summary[activePlan.id]}
          </p>
        </div>
        <Link
          href={ctaHref}
          className="w-full md:w-auto min-h-[52px] px-7 rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold inline-flex items-center justify-center whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A8532A]"
        >
          {ctaLabel}
        </Link>
      </div>

      {/* One shared feature list that applies equally to every billing choice */}
      <section
        aria-labelledby="shared-features-heading"
        className="rounded-[20px] border border-[#EAE4DC] bg-white p-6 md:p-7"
      >
        <div className="max-w-2xl mb-5">
          <h2
            id="shared-features-heading"
            className="font-display text-[20px] md:text-[22px] font-bold text-[#1C1917]"
          >
            {t.sharedTitle}
          </h2>
          <p className="mt-1.5 text-[14px] md:text-[15px] text-[#57534E] leading-[1.55]">
            {t.sharedSubtitle}
          </p>
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-[14.5px] text-[#1C1917]">
          {PLAN_FEATURES.map((feature) => (
            <li key={feature.key} className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-0.5 w-5 h-5 rounded-full bg-[#A8532A]/10 text-[#A8532A] inline-flex items-center justify-center shrink-0 text-[12px] font-bold"
              >
                ✓
              </span>
              <span className="leading-[1.45]">
                {lang === "ar" ? feature.labelAr : feature.labelEn}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
