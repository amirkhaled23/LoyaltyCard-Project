"use client";

import Link from "next/link";
import { PLAN_FEATURES, type PlanSpec } from "@/lib/plans";

/**
 * One plan card, used by the pricing page and by the landing page's pricing
 * section. Both read the same PLAN_FEATURES list, so a feature that changes
 * changes in both places, and a plan that does not have one shows a cross
 * instead of quietly losing a row.
 *
 * `selectable` turns the whole card into the control: the pricing page uses it
 * to pick a plan, the landing page to highlight one while every card keeps its
 * own button.
 */
export function PlanCard({
  plan,
  lang,
  ctaHref,
  selectable = false,
  selected = false,
  showExcluded = true,
  onSelect,
  onKeyDown,
  id,
}: {
  plan: PlanSpec;
  lang: "en" | "ar";
  ctaHref: string;
  selectable?: boolean;
  selected?: boolean;
  /** false lists only what the plan has; the landing page puts the rest in one block. */
  showExcluded?: boolean;
  onSelect?: () => void;
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
  id?: string;
}) {
  const name = lang === "ar" ? plan.nameAr : plan.nameEn;
  const badge = lang === "ar" ? plan.badgeAr : plan.badgeEn;
  const desc = lang === "ar" ? plan.descAr : plan.descEn;
  const cta = lang === "ar" ? plan.ctaAr : plan.ctaEn;
  const currency = lang === "ar" ? "ج.م" : "EGP";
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
  const trialAfter =
    lang === "ar" ? "بعدها 399 ج.م / شهريًا" : "then 399 EGP / month";

  const featureRows = PLAN_FEATURES.map((row) => ({
    key: row.key,
    label: lang === "ar" ? row.labelAr : row.labelEn,
    has: plan.includes.includes(row.key),
  })).filter((row) => showExcluded || row.has);

  const interactive = selectable
    ? {
        role: "radio" as const,
        "aria-checked": selected,
        tabIndex: 0,
        onClick: () => onSelect?.(),
        onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect?.();
            return;
          }
          onKeyDown?.(e);
        },
      }
    : {};

  return (
    <div
      id={id}
      {...interactive}
      className={`relative bg-white rounded-[22px] p-6 border flex flex-col justify-between transition-all duration-150 ease-out ${
        selectable ? "cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A8532A]" : ""
      } ${
        selected
          ? "border-2 border-[#A8532A] ring-2 ring-[#A8532A]/20 bg-[#FDF7F2] shadow-[0_8px_24px_rgba(168,83,42,0.16)]"
          : plan.highlight
          ? "border-[#A8532A] shadow-[0_8px_28px_rgba(168,83,42,0.12)]"
          : "border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.04)]"
      }`}
    >
      {selected && (
        <span
          aria-hidden="true"
          className="absolute top-4 end-4 w-6 h-6 rounded-full bg-[#A8532A] text-white flex items-center justify-center text-[13px] font-bold"
        >
          ✓
        </span>
      )}

      <div>
        {/* The price reads first: it is the thing being compared. */}
        {plan.id === "trial" ? (
          // A free trial is not a zero price with a paid price underneath it:
          // the price is the word, and what follows the trial is a footnote.
          <div className="flex items-end gap-1.5 pe-8">
            <p className="font-display text-[36px] font-bold leading-none">
              {lang === "ar" ? "مجاني" : "Free"}
            </p>
          </div>
        ) : (
          <div className="flex items-end gap-1.5 pe-8">
            <p className="font-display text-[36px] font-bold leading-none tabular-nums">
              {plan.priceEgp}
            </p>
            <p className="text-[13px] font-semibold text-[#57534E] pb-1">{currency}</p>
          </div>
        )}
        <p className="mt-1.5 text-[13px] font-medium text-[#57534E]">{period}</p>

        <h3 className="mt-4 font-display text-[21px] font-bold leading-[1.2] text-[#1C1917]">
          {name}
        </h3>
        {badge && (
          <p className="mt-1.5 text-[12px] font-semibold text-[#A8532A]">{badge}</p>
        )}
        <p className="mt-2 text-[13.5px] text-[#57534E]">{desc}</p>

        <p className="mt-5 text-[11px] font-bold uppercase tracking-wide text-[#57534E]">
          {lang === "ar" ? "اللي بتاخده" : "What you get"}
        </p>
        <ul className="mt-2.5 space-y-2.5 text-[13.5px]">
          {featureRows.map((row) => (
            <li key={row.key} className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className={`mt-0.5 w-4 shrink-0 text-center font-bold ${
                  row.has ? "text-[#A8532A]" : "text-[#6B6560]"
                }`}
              >
                {row.has ? "✓" : "✕"}
              </span>
              <span
                className={
                  row.has
                    ? "text-[#1C1917]"
                    : "text-[#6B6560] line-through decoration-[#A8A29E]"
                }
              >
                <span className="sr-only">
                  {(row.has ? (lang === "ar" ? "متاحة" : "Included") : lang === "ar" ? "غير متاحة" : "Not included") + ": "}
                </span>
                {row.label}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6">
        <Link
          href={ctaHref}
          onClick={(e) => e.stopPropagation()}
          className={`w-full h-[48px] rounded-[12px] inline-flex items-center justify-center text-[15px] font-semibold transition-colors ${
            selected || (!selectable && plan.highlight)
              ? "bg-[#A8532A] hover:bg-[#934621] text-white"
              : "bg-[#FBF8F4] hover:bg-[#EAE4DC]/60 text-[#1C1917] border border-[#EAE4DC]"
          }`}
        >
          {cta}
        </Link>
        {plan.id === "trial" && (
          <p className="mt-2 text-center text-[12px] text-[#57534E]">{trialAfter}</p>
        )}
      </div>
    </div>
  );
}
