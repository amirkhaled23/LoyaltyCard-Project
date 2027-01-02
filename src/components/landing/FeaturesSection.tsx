"use client";

import { useLanguage } from "@/lib/i18n";
import { BidiText } from "@/components/BidiText";
import { AppleWalletIcon, GoogleWalletIcon } from "./WalletBrandIcons";
import { landingCopy } from "./copy";

export function FeaturesSection(
  _props: {
    googleWalletActive?: boolean;
    appleWalletActive?: boolean;
  }
) {
  const { lang } = useLanguage();
  const t = landingCopy[lang].features;

  return (
    <section id="features" className="py-16 md:py-[88px] bg-white border-y border-[#E7DFD6]">
      <div className="max-w-[1152px] mx-auto px-5 md:px-8 space-y-10">
        <div data-reveal>
          <p className="eyebrow mb-2">
            {t.eyebrow}
          </p>
          <h2 className="font-display max-w-[672px] text-[30px] md:text-[40px] font-bold tracking-[-0.025em] leading-[1.1] text-[#24211F]">
            {t.title}
          </h2>
          <p className="mt-2.5 max-w-[576px] text-[16px] leading-[26px] text-[#5C554E]">
            {t.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {t.blocks.map((block, idx) => (
            <article
              key={block.id}
              data-reveal
              style={{ ["--reveal-i" as string]: idx } as React.CSSProperties}
              className="rounded-[24px] bg-[#F7F3EF] border border-[#E7DFD6] p-5 md:p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                {block.id === "wallets" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white border border-[#E7DFD6] text-[13px] font-medium text-[#24211F]">
                      <AppleWalletIcon className="w-[18px] h-[15px]" />
                      <bdi dir="ltr">Apple Wallet</bdi>
                    </span>
                    <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white border border-[#E7DFD6] text-[13px] font-medium text-[#24211F]">
                      <GoogleWalletIcon className="w-[18px] h-[15px]" />
                      <bdi dir="ltr">Google Wallet</bdi>
                    </span>
                  </div>
                )}

                <h3 className="font-display text-[22px] leading-[28px] tracking-[-0.01em] font-bold text-[#24211F]">
                  <BidiText text={block.title} lang={lang} />
                </h3>
                <p className="text-[14px] leading-[22px] text-[#5C554E]">
                  <BidiText text={block.desc} lang={lang} />
                </p>
              </div>

              <ul className="space-y-2 pt-3 border-t border-[#E7DFD6]">
                {block.bullets.map((bullet) => (
                  <li
                    key={bullet}
                    className="flex items-center gap-2.5 text-[14px] leading-[22px] font-medium text-[#24211F]"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#A8532A]/12 text-[#A8532A] inline-flex items-center justify-center shrink-0">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                    <BidiText text={bullet} lang={lang} />
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
