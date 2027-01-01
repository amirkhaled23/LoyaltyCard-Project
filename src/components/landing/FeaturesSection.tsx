"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { BidiText } from "@/components/BidiText";
import { AppleWalletIcon, GoogleWalletIcon } from "./WalletBrandIcons";
import { landingCopy } from "./copy";

function EssentialIcon({ id }: { id: string }) {
  const props = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  if (id === "staff") {
    return (
      <svg {...props}>
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    );
  }
  if (id === "automations") {
    return (
      <svg {...props}>
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

export function FeaturesSection({
  googleWalletActive = true,
  appleWalletActive = false,
}: {
  googleWalletActive?: boolean;
  appleWalletActive?: boolean;
}) {
  const { lang } = useLanguage();
  const t = landingCopy[lang].features;
  const [shieldRating, setShieldRating] = useState<number>(5);

  return (
    <section id="features" className="py-16 md:py-22 bg-white border-y border-[#E7DFD6]">
      <div className="max-w-6xl mx-auto px-5 md:px-8 space-y-8">
        <div data-reveal className="max-w-xl">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#A8532A] mb-2">
            {t.eyebrow}
          </p>
          <h2 className="font-display text-[30px] md:text-[40px] font-bold tracking-[-0.025em] leading-[1.12] text-[#24211F]">
            {t.title}
          </h2>
          <p className="mt-2.5 text-[16px] text-[#5C554E] leading-[1.6]">
            {t.subtitle}
          </p>
        </div>

        {/* Row 1: Wallet Support (Apple prioritized) + Programs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Wallets Block */}
          <article
            data-reveal
            className="lg:col-span-7 rounded-[22px] bg-[#24211F] text-white p-7 md:p-8 flex flex-col justify-between gap-6"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[10px] bg-white/10 border border-white/15 text-[12.5px] font-semibold">
                  <AppleWalletIcon className="w-[18px] h-[15px]" />
                  <bdi dir="ltr">Apple Wallet</bdi>
                </span>
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[10px] bg-white/10 border border-white/15 text-[12.5px] font-semibold">
                  <GoogleWalletIcon className="w-[18px] h-[15px]" />
                  <bdi dir="ltr">Google Wallet</bdi>
                </span>
              </div>
              <h3 className="font-display text-[23px] font-bold text-white leading-tight">
                <BidiText text={t.wallets.title} lang={lang} />
              </h3>
              <p className="text-[14.5px] text-white/75 leading-[1.6]">
                {t.wallets.desc}
              </p>
            </div>

            <ul className="space-y-2 text-[13px] pt-4 border-t border-white/12">
              <li className="flex items-center gap-2 text-white/90">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    appleWalletActive ? "bg-emerald-400" : "bg-[#D9B99F]"
                  }`}
                  aria-hidden="true"
                />
                <BidiText text={t.wallets.statusApple} lang={lang} />
              </li>
              <li className="flex items-center gap-2 text-white/90">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    googleWalletActive ? "bg-emerald-400" : "bg-[#D9B99F]"
                  }`}
                  aria-hidden="true"
                />
                <BidiText text={t.wallets.statusGoogle} lang={lang} />
              </li>
              <li className="flex items-center gap-2 text-white/90">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
                <BidiText text={t.wallets.statusWeb} lang={lang} />
              </li>
            </ul>
          </article>

          {/* Programs Block */}
          <article
            data-reveal
            style={{ ["--reveal-i" as string]: 1 } as React.CSSProperties}
            className="lg:col-span-5 rounded-[22px] bg-[#F7F3EF] border border-[#E7DFD6] p-7 md:p-8 flex flex-col justify-between gap-6"
          >
            <div className="space-y-3">
              <h3 className="font-display text-[23px] font-bold text-[#24211F] leading-tight">
                <BidiText text={t.programs.title} lang={lang} />
              </h3>
              <p className="text-[14.5px] text-[#5C554E] leading-[1.6]">
                <BidiText text={t.programs.desc} lang={lang} />
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {t.programs.chips.map((chip) => (
                <span
                  key={chip}
                  className="px-3 py-1.5 rounded-full bg-white border border-[#E7DFD6] text-[12.5px] font-semibold text-[#24211F]"
                >
                  <BidiText text={chip} lang={lang} />
                </span>
              ))}
            </div>
          </article>
        </div>

        {/* Row 2: Smart Review Shield + 3 Counter & Retention Essentials */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Interactive Smart Review Shield */}
          <aside
            data-reveal
            className="lg:col-span-5 rounded-[22px] border border-[#E7DFD6] bg-[#F7F3EF] p-6 md:p-7 flex flex-col justify-between gap-5"
          >
            <div className="space-y-1.5">
              <span className="inline-block text-[11px] font-bold uppercase tracking-[0.12em] text-[#A8532A]">
                {t.shield.badge}
              </span>
              <h3 className="font-display text-[21px] font-bold text-[#24211F]">
                {t.shield.title}
              </h3>
              <p className="text-[14px] text-[#5C554E] leading-[1.55]">
                {t.shield.desc}
              </p>
            </div>

            <div className="rounded-[15px] bg-white border border-[#E7DFD6] p-4 space-y-3">
              <p className="text-[12px] font-semibold text-[#5C554E] text-center">
                {t.shield.prompt}
              </p>
              <div className="flex items-center justify-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setShieldRating(star)}
                    aria-label={`${star} stars`}
                    aria-pressed={shieldRating === star}
                    className={`w-10 h-10 rounded-[10px] text-[17px] transition-colors cursor-pointer border ${
                      star <= shieldRating
                        ? "bg-[#FDF7F2] border-[#D9B99F] text-[#A8532A]"
                        : "bg-[#F7F3EF] border-[#E7DFD6] text-[#9A9086]"
                    }`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <div
                className={`rounded-[11px] px-3 py-2.5 text-[12.5px] font-medium border transition-colors ${
                  shieldRating >= 4
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : "bg-amber-50 border-amber-200 text-amber-900"
                }`}
              >
                <span className="font-bold">
                  {shieldRating >= 4 ? t.shield.goodLabel : t.shield.badLabel}:
                </span>{" "}
                {shieldRating >= 4 ? t.shield.goodAction : t.shield.badAction}
              </div>
            </div>
          </aside>

          {/* 3 Compact Operational Essentials */}
          <div
            data-reveal
            className="lg:col-span-7 rounded-[22px] border border-[#E7DFD6] bg-white divide-y divide-[#E7DFD6] flex flex-col justify-center px-6 md:px-8"
          >
            {t.essentials.map((item) => (
              <div key={item.id} className="py-5 flex items-start gap-4">
                <span className="w-10 h-10 rounded-[12px] bg-[#FDF7F2] border border-[#D9B99F]/60 text-[#A8532A] inline-flex items-center justify-center shrink-0 mt-0.5">
                  <EssentialIcon id={item.id} />
                </span>
                <div className="space-y-1">
                  <h3 className="font-display text-[17px] font-bold text-[#24211F]">
                    <BidiText text={item.title} lang={lang} />
                  </h3>
                  <p className="text-[14px] text-[#5C554E] leading-[1.55]">
                    <BidiText text={item.desc} lang={lang} />
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
