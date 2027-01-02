"use client";

import { useMemo } from "react";
import { useLanguage } from "@/lib/i18n";
import { qrSvgFor } from "@/lib/qr-svg";
import { BidiText } from "@/components/BidiText";
import { DEMO_CARD_URL, landingCopy } from "./copy";

export function HowItWorksSection() {
  const { lang } = useLanguage();
  const t = landingCopy[lang].how;
  const ar = lang === "ar";
  const miniQr = useMemo(() => qrSvgFor(DEMO_CARD_URL, { margin: 1 }), []);

  return (
    <section id="how-it-works" className="py-16 md:py-[88px] bg-white border-b border-[#E7DFD6]">
      <div className="max-w-[1152px] mx-auto px-5 md:px-8">
        <div data-reveal className="mb-10 md:mb-12">
          <p className="eyebrow mb-2">
            {t.eyebrow}
          </p>
          <h2 className="font-display max-w-[672px] text-[30px] md:text-[40px] font-bold tracking-[-0.025em] leading-[1.1] text-[#24211F]">
            {t.title}
          </h2>
          <p className="mt-2.5 max-w-[576px] text-[16px] text-[#5C554E] leading-[26px]">
            {t.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {t.steps.map((step, idx) => (
            <div
              key={step.id}
              data-reveal
              style={{ ["--reveal-i" as string]: idx } as React.CSSProperties}
              className="rounded-[24px] bg-[#F7F3EF] border border-[#E7DFD6] p-6 md:p-7 flex flex-col gap-6 transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#A8532A]/45 hover:shadow-[0_14px_32px_rgba(36,33,31,0.08)]"
            >
              {/* Visual Mini-Preview */}
              <div className="preserve-light h-[132px] rounded-[14px] bg-white border border-[#E7DFD6] flex items-center justify-center px-4">
                {step.id === "join" && (
                  <div className="flex items-center gap-4">
                    <div
                      className="w-[74px] h-[74px] rounded-[12px] border border-[#E7DFD6] p-1 bg-white overflow-hidden shrink-0"
                      role="img"
                      aria-label={ar ? "كود QR تجريبي" : "Sample QR code"}
                      dangerouslySetInnerHTML={{ __html: miniQr }}
                    />
                    <div className="space-y-1">
                      <p className="text-[12px] leading-[18px] font-bold text-[#24211F]">
                        {ar ? "امسح وابدأ" : "Scan & save"}
                      </p>
                      <p className="text-[12px] leading-[18px] text-[#5C554E]">
                        {ar ? "الاسم + رقم الموبايل" : "Name + phone"}
                      </p>
                    </div>
                  </div>
                )}

                {step.id === "collect" && (
                  <div className="w-full max-w-[200px] space-y-2.5">
                    <div className="flex items-center justify-between text-[12px] leading-[18px] font-semibold text-[#5C554E]">
                      <span>{ar ? "روست آند كو" : "Roast & Co."}</span>
                      <span className="tabular-nums text-[#24211F]" dir="ltr">6 / 8</span>
                    </div>
                    <div className="grid grid-cols-4 gap-2 justify-items-center">
                      {Array.from({ length: 8 }, (_, i) => {
                        const filled = i < 6;
                        return (
                          <span
                            key={i}
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] leading-[18px] font-bold ${
                              filled
                                ? "bg-[#A8532A] text-white"
                                : "bg-[#F7F3EF] border border-[#E7DFD6] text-[#9A9086]"
                            }`}
                          >
                            {filled ? "✓" : i + 1}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {step.id === "reward" && (
                  <div className="w-full max-w-[210px] rounded-[12px] bg-[#24211F] text-white p-3.5 flex items-center gap-3 shadow-[0_6px_16px_rgba(36,33,31,0.14)]">
                    <span className="w-9 h-9 rounded-[12px] bg-[#A8532A] text-white inline-flex items-center justify-center shrink-0">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="8" width="18" height="4" rx="1" />
                        <path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
                        <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12px] leading-[18px] font-bold uppercase tracking-[0.08em] text-[#E3C6A8]">
                        {ar ? "مكافأة جاهزة" : "Unlocked"}
                      </p>
                      <p className="text-[14px] leading-[22px] font-bold truncate">
                        {ar ? "قهوة مجانية" : "Free coffee"}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Concise Copy */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <span className="text-[12px] leading-[18px] font-bold text-[#A8532A] tabular-nums" dir="ltr">
                    {step.num}
                  </span>
                  <h3 className="font-display text-[22px] leading-[28px] tracking-[-0.01em] font-bold text-[#24211F]">
                    {step.title}
                  </h3>
                </div>
                <p className="text-[14px] leading-[22px] text-[#5C554E]">
                  <BidiText text={step.desc} lang={lang} />
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
