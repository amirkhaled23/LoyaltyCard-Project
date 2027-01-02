"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { WalletPassPreview } from "@/components/WalletPassPreview";
import { BidiText } from "@/components/BidiText";
import { qrSvgFor } from "@/lib/qr-svg";
import { walletDesign } from "@/lib/wallet-card";
import { DEMO_CARD_PATH, DEMO_CARD_URL, landingCopy } from "./copy";

type ShowcaseTab = "card" | "staff" | "dashboard";

export function ProductShowcase() {
  const { lang } = useLanguage();
  const t = landingCopy[lang].showcase;
  const ar = lang === "ar";
  const [tab, setTab] = useState<ShowcaseTab>("card");
  const [demoStaffStamps, setDemoStaffStamps] = useState(5);

  const qrSvg = useMemo(() => qrSvgFor(DEMO_CARD_URL, { margin: 1 }), []);
  const design = useMemo(() => walletDesign({ brand_color: "#2A1E1A" }), []);

  const current = t[tab];

  return (
    <section id="product" className="py-16 md:py-[88px] bg-[#F7F3EF]">
      <div className="max-w-[1152px] mx-auto px-5 md:px-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div data-reveal>
            <p className="eyebrow mb-2">{t.eyebrow}</p>
            <h2 className="font-display max-w-[672px] text-[30px] md:text-[40px] font-bold tracking-[-0.025em] leading-[1.1] text-[#24211F]">
              {t.title}
            </h2>
            <p className="mt-2.5 max-w-[576px] text-[16px] leading-[26px] text-[#5C554E]">
              {t.subtitle}
            </p>
          </div>

          {/* 3-Tab Single-Row Bar */}
          <div
            role="tablist"
            aria-label={t.eyebrow}
            className="inline-flex items-center gap-1 p-1 rounded-[12px] bg-white border border-[#E7DFD6] w-fit overflow-x-auto max-w-full"
          >
            {t.tabs.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id as ShowcaseTab)}
                  className={`min-h-[40px] px-4 rounded-[12px] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#24211F] text-white"
                      : "text-[#5C554E] hover:text-[#24211F]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Showcase Panel */}
        <div
          data-reveal
          className="rounded-[24px] border border-[#E7DFD6] bg-white overflow-hidden grid grid-cols-1 lg:grid-cols-12"
        >
          {/* Copy Side */}
          <div className="lg:col-span-5 p-6 md:p-8 flex flex-col justify-center space-y-4 border-b lg:border-b-0 lg:border-e border-[#E7DFD6]">
            <h3 className="font-display text-[22px] leading-[28px] tracking-[-0.01em] font-bold text-[#24211F]">
              {current.title}
            </h3>
            <p className="text-[14px] leading-[22px] text-[#5C554E]">
              {current.desc}
            </p>
            <ul className="space-y-2.5 pt-1">
              {current.bullets.map((b) => (
                <li
                  key={b}
                  className="flex items-start gap-2.5 text-[14px] leading-[22px] text-[#24211F]"
                >
                  <span className="w-5 h-5 rounded-full bg-[#A8532A]/12 text-[#A8532A] inline-flex items-center justify-center shrink-0 mt-0.5">
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                  <BidiText text={b} lang={lang} />
                </li>
              ))}
            </ul>
            <p className="text-[12px] leading-[18px] text-[#78716C] pt-2 border-t border-[#E7DFD6]">
              {current.previewNote}
            </p>
          </div>

          {/* Visual Side */}
          <div className="lg:col-span-7 bg-[#F7F3EF] p-6 md:p-8 flex items-center justify-center min-h-[390px]">
            {tab === "card" && (
              <div className="preserve-light flex flex-col sm:flex-row items-center gap-6 justify-center w-full">
                <div className="w-full max-w-[242px]">
                  <WalletPassPreview
                    shopName={ar ? "روست آند كو" : "Roast & Co."}
                    logoUrl={null}
                    stripUrl="/roast-and-co-strip.jpg"
                    memberName={ar ? "مريم" : "Mariam"}
                    rewardLabel={ar ? "قهوة مجانية" : "Free coffee"}
                    count={6}
                    target={8}
                    mode="stamps"
                    bg={design.bg}
                    fg={design.fg}
                    labelColor={design.label}
                    qrSvg={qrSvg}
                    lang={lang}
                    code="4021 8837 1190"
                  />
                </div>
                <div className="w-full max-w-[228px] rounded-[24px] bg-[#24211F] text-white p-5 space-y-3 shadow-[0_14px_30px_rgba(36,33,31,0.16)]">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#E3C6A8]">
                    {ar ? "ظهر الكارت" : "Back of card"}
                  </p>
                  <div className="space-y-2.5 text-[12px] divide-y divide-white/10">
                    <div className="pt-1">
                      <p className="text-[10px] uppercase text-white/55">
                        {ar ? "آخر رسالة" : "Latest alert"}
                      </p>
                      <p className="text-white/95 mt-0.5 leading-snug">
                        {ar
                          ? "باقي ختمين على قهوتك المجانية!"
                          : "2 stamps left for your free coffee."}
                      </p>
                    </div>
                    <div className="pt-2.5">
                      <p className="text-[10px] uppercase text-white/55">
                        {ar ? "تقييم جوجل" : "Google Reviews"}
                      </p>
                      <p className="text-[#E3C6A8] mt-0.5 truncate" dir="ltr">
                        g.page/r/your-shop
                      </p>
                    </div>
                    <div className="pt-2.5">
                      <p className="text-[10px] uppercase text-white/55">
                        {ar ? "مواعيد العمل" : "Hours"}
                      </p>
                      <p className="text-white/85 mt-0.5" dir="ltr">
                        8:00 AM – 11:00 PM
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Authentic Staff Counter Preview matching /s/[slug] */}
            {tab === "staff" && (
              <div className="preserve-light w-full max-w-[340px] rounded-[24px] bg-[#24211F] p-2 shadow-[0_18px_38px_rgba(36,33,31,0.18)]">
                <div className="rounded-[18px] bg-[#FBF8F4] p-4 space-y-3 text-[#1C1917]">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#EAE4DC]">
                    <div>
                      <p className="text-[11px] text-[#78716C]">
                        {ar ? "شاشة الكاشير · PIN" : "Staff counter · PIN"}
                      </p>
                      <p className="text-[14px] font-bold">
                        {ar ? "روست آند كو" : "Roast & Co."}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                      {ar ? "أوفلاين جاهز" : "Offline ready"}
                    </span>
                  </div>

                  {/* Quick Phone Search Bar */}
                  <div className="h-9 rounded-[10px] bg-white border border-[#EAE4DC] px-3 flex items-center justify-between text-[12px] text-[#78716C]">
                    <span dir="ltr">010 1234 5678</span>
                    <span className="text-[#A8532A] font-semibold">
                      {ar ? "تم البحث" : "Found"}
                    </span>
                  </div>

                  {/* Found Member Card */}
                  <div className="rounded-[14px] bg-white border border-[#EAE4DC] p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-bold">
                          {ar ? "مريم أحمد" : "Mariam Ahmed"}
                        </p>
                        <p className="text-[11px] text-[#78716C]">
                          {ar ? "قهوة مجانية" : "Free coffee"}
                        </p>
                      </div>
                      <span
                        className="px-2.5 py-1 rounded-full bg-[#F7F3EF] border border-[#EAE4DC] text-[12px] font-bold tabular-nums"
                        dir="ltr"
                      >
                        {demoStaffStamps} / 8
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 justify-items-center">
                      {Array.from({ length: 8 }, (_, idx) => {
                        const filled = idx < demoStaffStamps;
                        return (
                          <div
                            key={idx}
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold transition-colors ${
                              filled
                                ? "bg-[#A8532A] text-white"
                                : "bg-[#F7F3EF] border border-[#EAE4DC] text-[#78716C]"
                            }`}
                          >
                            {filled ? "✓" : idx + 1}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDemoStaffStamps((n) => (n >= 8 ? 5 : n + 1))
                      }
                      className="h-10 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[13px] font-semibold cursor-pointer transition-colors"
                    >
                      {demoStaffStamps >= 8
                        ? ar
                          ? "إعادة"
                          : "Reset"
                        : ar
                          ? "+1 ختم"
                          : "+1 Stamp"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDemoStaffStamps(0)}
                      disabled={demoStaffStamps < 8}
                      className="h-10 rounded-[12px] bg-[#24211F] text-white text-[13px] font-semibold disabled:opacity-35 cursor-pointer transition-colors"
                    >
                      {ar ? "صرف المكافأة" : "Redeem"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Authentic Owner Analytics v1 Preview matching /app/analytics */}
            {tab === "dashboard" && (
              <div className="preserve-light w-full max-w-[500px] rounded-[22px] bg-[#FBF8F4] border border-[#EAE4DC] shadow-[0_14px_34px_rgba(36,33,31,0.08)] overflow-hidden text-[#1C1917]">
                <div className="px-4 py-3 bg-white border-b border-[#EAE4DC] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full bg-[#A8532A] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-[13px] font-bold truncate">
                      {ar ? "تحليلات روست آند كو" : "Roast & Co. — Analytics"}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F7F3EF] border border-[#EAE4DC] text-[#57534E] text-[11px] font-semibold shrink-0">
                    30D
                  </span>
                </div>

                <div className="p-4 space-y-3">
                  {/* Core Health Row */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      {
                        label: ar ? "الأعضاء" : "Members",
                        val: "148",
                        delta: "+14%",
                      },
                      {
                        label: ar ? "نشطين" : "Active",
                        val: "64",
                        delta: "+9%",
                      },
                      {
                        label: ar ? "نسبة التكرار" : "Repeat rate",
                        val: "42%",
                        delta: "+6%",
                      },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="rounded-[14px] bg-white border border-[#EAE4DC] p-3"
                      >
                        <p className="text-[11px] text-[#78716C]">{s.label}</p>
                        <div className="flex items-baseline justify-between gap-1 mt-1">
                          <span className="text-[18px] font-bold tabular-nums">
                            {s.val}
                          </span>
                          <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                            {s.delta}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Needs Action Now Row */}
                  <div className="rounded-[14px] bg-white border border-[#EAE4DC] p-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[12px] font-bold text-[#1C1917]">
                        {ar
                          ? "باقي ختم واحد على المكافأة"
                          : "One step from a reward"}
                      </p>
                      <p className="text-[11px] text-[#78716C]">
                        {ar
                          ? "18 عميل · 12 متاح إرسال تنبيه"
                          : "18 members · 12 reachable now"}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-[10px] bg-[#A8532A] text-white text-[11px] font-semibold shrink-0">
                      {ar ? "افتح القائمة" : "Open list"}
                    </span>
                  </div>

                  {/* Mini Visit Days Bars */}
                  <div className="rounded-[14px] bg-white border border-[#EAE4DC] p-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#78716C]">
                      <span className="font-semibold text-[#1C1917]">
                        {ar ? "أيام الزيارة" : "Visit days"}
                      </span>
                      <span>{ar ? "آخر 10 أيام" : "Last 10 days"}</span>
                    </div>
                    <div className="h-12 flex items-end gap-1.5">
                      {[35, 55, 42, 70, 62, 85, 50, 76, 92, 68].map((h, i) => (
                        <div
                          key={i}
                          className="flex-1 rounded-t-[4px] bg-[#A8532A]/85"
                          style={{ height: `${h}%` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Restored Live Demo Strip */}
        <div
          data-reveal
          className="rounded-[24px] border border-[#E7DFD6] bg-white p-5 md:p-6 flex flex-col sm:flex-row items-center justify-between gap-5"
        >
          <div className="flex items-center gap-4 text-center sm:text-start">
            <div
              className="preserve-light hidden sm:block w-[68px] h-[68px] rounded-[12px] border border-[#E7DFD6] p-1 bg-white overflow-hidden shrink-0"
              role="img"
              aria-label={t.liveBar.qrCaption}
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
            <div className="space-y-1">
              <p className="eyebrow text-[#A8532A]">{t.liveBar.badge}</p>
              <h3 className="font-display text-[22px] leading-[28px] tracking-[-0.01em] font-bold text-[#24211F]">
                {t.liveBar.title}
              </h3>
              <p className="text-[14px] leading-[22px] text-[#5C554E]">
                {t.liveBar.desc}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0 w-full sm:w-auto">
            <Link
              href={DEMO_CARD_PATH}
              className="flex-1 sm:flex-none inline-flex items-center justify-center h-12 px-6 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold transition-colors whitespace-nowrap"
            >
              {t.liveBar.instantDemo}
            </Link>
            <Link
              href="/demo"
              className="flex-1 sm:flex-none inline-flex items-center justify-center h-12 px-6 rounded-[12px] bg-[#F7F3EF] border border-[#E7DFD6] hover:border-[#A8532A]/40 text-[#24211F] text-[15px] font-semibold transition-colors whitespace-nowrap"
            >
              {t.liveBar.openCard}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
