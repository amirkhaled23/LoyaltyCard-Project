"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { WalletPassPreview } from "@/components/WalletPassPreview";
import { BidiText } from "@/components/BidiText";
import { qrSvgFor } from "@/lib/qr-svg";
import { walletDesign } from "@/lib/wallet-card";
import { DEMO_CARD_PATH, DEMO_CARD_URL, landingCopy } from "./copy";

type ShowcaseTab = "card" | "staff" | "dashboard" | "reviews";

export function ProductShowcase() {
  const { lang } = useLanguage();
  const t = landingCopy[lang].showcase;
  const shield = landingCopy[lang].features.shield;
  const ar = lang === "ar";
  // Default to the real Customer Card component.
  const [tab, setTab] = useState<ShowcaseTab>("card");
  const [demoStaffStamps, setDemoStaffStamps] = useState(5);
  const [shieldRating, setShieldRating] = useState(5);

  const qrSvg = useMemo(() => qrSvgFor(DEMO_CARD_URL, { margin: 1 }), []);
  const design = useMemo(() => walletDesign({ brand_color: "#24211F" }), []);

  const current = t[tab];

  return (
    <section id="product" className="py-16 md:py-[88px] bg-[#F7F3EF]">
      <div className="max-w-[1152px] mx-auto px-5 md:px-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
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

          {/* Tab Bar */}
          <div
            role="tablist"
            aria-label={t.eyebrow}
            className="inline-flex flex-wrap gap-1 p-1 rounded-[12px] bg-white border border-[#E7DFD6] w-fit"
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
          <div className="lg:col-span-5 p-5 md:p-6 flex flex-col justify-center space-y-4 border-b lg:border-b-0 lg:border-e border-[#E7DFD6]">
            <h3 className="font-display text-[22px] leading-[28px] tracking-[-0.01em] font-bold text-[#24211F]">
              {current.title}
            </h3>
            <p className="text-[14px] leading-[22px] text-[#5C554E]">
              {current.desc}
            </p>
            <ul className="space-y-2.5 pt-1">
              {current.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-[14px] leading-[22px] text-[#24211F]">
                  <span className="w-5 h-5 rounded-full bg-[#A8532A]/12 text-[#A8532A] inline-flex items-center justify-center shrink-0 mt-0.5">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
          <div className="lg:col-span-7 bg-[#F7F3EF] p-5 md:p-6 flex items-center justify-center min-h-[370px]">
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
                <div className="w-full max-w-[228px] rounded-[18px] bg-[#24211F] text-white p-4 space-y-3 shadow-[0_14px_30px_rgba(36,33,31,0.16)]">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#D9B99F]">
                    {ar ? "ظهر الكارت" : "Back of card"}
                  </p>
                  <div className="space-y-2.5 text-[11.5px] divide-y divide-white/10">
                    <div className="pt-1">
                      <p className="text-[9.5px] uppercase text-white/55">{ar ? "آخر رسالة" : "Latest alert"}</p>
                      <p className="text-white/95 mt-0.5 leading-snug">
                        {ar ? "باقي ختمين على قهوتك المجانية!" : "2 stamps left for your free coffee."}
                      </p>
                    </div>
                    <div className="pt-2.5">
                      <p className="text-[9.5px] uppercase text-white/55">{ar ? "تقييم جوجل" : "Google Reviews"}</p>
                      <p className="text-[#D9B99F] mt-0.5 truncate" dir="ltr">g.page/r/your-shop</p>
                    </div>
                    <div className="pt-2.5">
                      <p className="text-[9.5px] uppercase text-white/55">{ar ? "مواعيد العمل" : "Hours"}</p>
                      <p className="text-white/85 mt-0.5" dir="ltr">8:00 AM – 11:00 PM</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === "staff" && (
              <div className="preserve-light w-full max-w-[330px] rounded-[24px] bg-[#24211F] p-2.5 shadow-[0_18px_38px_rgba(36,33,31,0.2)]">
                <div className="rounded-[18px] bg-white p-4 space-y-4 text-[#24211F]">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E7DFD6]">
                    <div>
                      <p className="text-[11px] text-[#5C554E]">{ar ? "شاشة الكاشير" : "Staff screen"}</p>
                      <p className="text-[13.5px] font-bold">{ar ? "روست آند كو" : "Roast & Co."}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10.5px] font-bold">
                      {ar ? "أوفلاين جاهز" : "Offline ready"}
                    </span>
                  </div>
                  <div className="rounded-[12px] bg-[#F7F3EF] border border-[#E7DFD6] p-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[13.5px] font-bold">{ar ? "مريم أحمد" : "Mariam Ahmed"}</p>
                      <p className="text-[11px] text-[#5C554E] tabular-nums" dir="ltr">010 •••• 5678</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E7DFD6] text-[13px] font-bold tabular-nums" dir="ltr">
                      {demoStaffStamps} / 8
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {Array.from({ length: 8 }, (_, idx) => {
                      const filled = idx < demoStaffStamps;
                      return (
                        <div
                          key={idx}
                          className={`aspect-square rounded-full flex items-center justify-center text-[12px] font-bold transition-colors ${
                            filled
                              ? "bg-[#A8532A] text-white"
                              : "bg-[#F7F3EF] border border-[#E7DFD6] text-[#9A9086]"
                          }`}
                        >
                          {filled ? "✓" : idx + 1}
                        </div>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDemoStaffStamps((n) => (n >= 8 ? 5 : n + 1))}
                      className="h-11 rounded-[10px] bg-[#A8532A] hover:bg-[#934621] text-white text-[13px] font-semibold cursor-pointer transition-colors"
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
                      className="h-11 rounded-[10px] bg-[#24211F] text-white text-[13px] font-semibold disabled:opacity-35 cursor-pointer transition-colors"
                    >
                      {ar ? "صرف المكافأة" : "Redeem"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {tab === "dashboard" && (
              <div className="preserve-light w-full max-w-[520px] rounded-[18px] bg-white border border-[#E7DFD6] shadow-[0_14px_34px_rgba(36,33,31,0.08)] overflow-hidden text-[#24211F]">
                <div className="px-5 py-3.5 bg-[#FAF7F3] border-b border-[#E7DFD6] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#A8532A] shrink-0" aria-hidden="true" />
                    <span className="text-[13px] font-bold truncate">
                      {ar ? "روست آند كو — لوحة المحل" : "Roast & Co. — Dashboard"}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#F7F3EF] border border-[#E7DFD6] text-[#5C554E] text-[10.5px] font-semibold shrink-0">
                    {ar ? "بيانات مثال" : "Sample data"}
                  </span>
                </div>
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: ar ? "الأعضاء" : "Members", val: ar ? "غير محدود" : "Unlimited" },
                      { label: ar ? "الزيارات" : "Visits", val: ar ? "سجل حي" : "Live log" },
                      { label: ar ? "التصدير" : "Export", val: "CSV" },
                    ].map((s) => (
                      <div key={s.label} className="rounded-[12px] bg-[#F7F3EF] border border-[#E7DFD6] p-3">
                        <p className="text-[11px] text-[#5C554E]">{s.label}</p>
                        <p className="text-[13.5px] font-bold mt-0.5 text-[#24211F]">
                          {s.val}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-[12px] border border-[#E7DFD6] divide-y divide-[#E7DFD6]">
                    {[
                      {
                        name: ar ? "مريم أحمد" : "Mariam Ahmed",
                        progress: "6 / 8",
                        pct: 75,
                        status: ar ? "باقي ختمين" : "2 left",
                      },
                      {
                        name: ar ? "يوسف علي" : "Youssef Ali",
                        progress: "8 / 8",
                        pct: 100,
                        status: ar ? "مكافأة جاهزة" : "Reward ready",
                      },
                      {
                        name: ar ? "هناء كريم" : "Hana Karim",
                        progress: "3 / 8",
                        pct: 37,
                        status: ar ? "نشط" : "Active",
                      },
                    ].map((m) => (
                      <div key={m.name} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold truncate">{m.name}</p>
                          <p className="text-[11px] text-[#5C554E]">{m.status}</p>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="w-16 h-1.5 rounded-full bg-[#E7DFD6] overflow-hidden">
                            <div
                              className="h-full bg-[#A8532A]"
                              style={{ width: `${m.pct}%` }}
                            />
                          </div>
                          <span className="text-[12px] font-bold tabular-nums w-9 text-end" dir="ltr">
                            {m.progress}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === "reviews" && (
              <div className="preserve-light w-full max-w-[380px] rounded-[24px] bg-white border border-[#E7DFD6] p-5 md:p-6 space-y-4">
                <div className="space-y-1">
                  <p className="eyebrow">{shield.badge}</p>
                  <h4 className="font-display text-[22px] leading-[28px] tracking-[-0.01em] font-bold text-[#24211F]">
                    {shield.title}
                  </h4>
                  <p className="text-[14px] leading-[22px] text-[#5C554E]">{shield.prompt}</p>
                </div>
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setShieldRating(star)}
                      aria-label={`${star} stars`}
                      aria-pressed={shieldRating === star}
                      className={`w-11 h-11 rounded-[12px] text-[18px] transition-colors cursor-pointer border ${
                        star <= shieldRating
                          ? "bg-[#F7F3EF] border-[#A8532A] text-[#A8532A]"
                          : "bg-white border-[#E7DFD6] text-[#9A9086]"
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
                <div
                  className={`rounded-[12px] px-3.5 py-3 text-[14px] leading-[22px] font-medium border transition-colors ${
                    shieldRating >= 4
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : "bg-amber-50 border-amber-200 text-amber-900"
                  }`}
                >
                  <span className="font-bold">
                    {shieldRating >= 4 ? shield.goodLabel : shield.badLabel}:
                  </span>{" "}
                  {shieldRating >= 4 ? shield.goodAction : shield.badAction}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Integrated Live Demo QR Strip */}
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
              <p className="eyebrow text-[#1F7A4D]">
                {t.liveBar.badge}
              </p>
              <h3 className="font-display text-[22px] leading-[28px] tracking-[-0.01em] font-bold text-[#24211F]">
                {t.liveBar.title}
              </h3>
              <p className="text-[14px] leading-[22px] text-[#5C554E]">{t.liveBar.desc}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0 w-full sm:w-auto">
            <Link
              href={DEMO_CARD_PATH}
              className="flex-1 sm:flex-none inline-flex items-center justify-center h-11 md:h-12 px-6 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold transition-colors whitespace-nowrap"
            >
              {t.liveBar.openCard}
            </Link>
            <Link
              href="/demo"
              className="flex-1 sm:flex-none inline-flex items-center justify-center h-11 md:h-12 px-6 rounded-[12px] bg-[#F7F3EF] border border-[#E7DFD6] hover:border-[#A8532A]/40 text-[#24211F] text-[15px] font-semibold transition-colors whitespace-nowrap"
            >
              {t.liveBar.instantDemo}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
