"use client";

import { useLanguage } from "@/lib/i18n";
import { BidiText } from "@/components/BidiText";
import { landingCopy } from "./copy";

export function IndustriesSection() {
  const { lang } = useLanguage();
  const t = landingCopy[lang].industries;

  return (
    <section id="industries" className="py-16 md:py-[88px] bg-[#F7F3EF]">
      <div className="max-w-[1152px] mx-auto px-5 md:px-8">
        <div data-reveal className="mb-10">
          <p className="eyebrow mb-2">
            {t.eyebrow}
          </p>
          <h2 className="font-display max-w-[672px] text-[30px] md:text-[40px] font-bold tracking-[-0.025em] leading-[1.1] text-[#24211F]">
            {t.title}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {t.items.map((item, idx) => (
            <article
              key={item.id}
              data-reveal
              style={{ ["--reveal-i" as string]: idx } as React.CSSProperties}
              className="group rounded-[24px] border border-[#E7DFD6] bg-white overflow-hidden flex flex-col transition-shadow duration-200 hover:shadow-[0_12px_28px_rgba(36,33,31,0.07)]"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F7F3EF]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image}
                  alt={item.alt}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
              </div>
              <div className="p-5 md:p-6 flex-1 flex flex-col justify-between gap-3.5">
                <div className="space-y-1">
                  <h3 className="font-display text-[22px] leading-[28px] tracking-[-0.01em] font-bold text-[#24211F]">
                    {item.title}
                  </h3>
                  <p className="text-[14px] leading-[22px] text-[#5C554E]">
                    {item.desc}
                  </p>
                </div>
                <p className="pt-3 border-t border-[#E7DFD6] text-[12px] leading-[18px] text-[#24211F]">
                  <span className="font-bold text-[#A8532A]">{t.examplePrefix}</span>{" "}
                  <BidiText text={item.example} lang={lang} />
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
