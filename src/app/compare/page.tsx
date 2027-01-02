"use client";

import Link from "next/link";
import { useEffect } from "react";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { SealMark } from "@/components/SealMark";

interface CompareRow {
  featureAr: string;
  featureEn: string;
  sealAr: string;
  sealEn: string;
  revioAr: string;
  revioEn: string;
}

const ROWS: CompareRow[] = [
  {
    featureAr: "السعر الشهري",
    featureEn: "Monthly pricing",
    sealAr: "399 ج.م / شهريًا (كل المزايا)",
    sealEn: "399 EGP / mo (all features)",
    revioAr: "$25 Starter · $69 Growth",
    revioEn: "$25 Starter · $69 Growth",
  },
  {
    featureAr: "تجربة مجانية",
    featureEn: "Free trial",
    sealAr: "14 يوم مجانًا بالكامل",
    sealEn: "14-day full free trial",
    revioAr: "لا يوجد تجربة مجانية",
    revioEn: "No free trial",
  },
  {
    featureAr: "حملات الرسائل والإشعارات",
    featureEn: "Push campaigns included",
    sealAr: "مشمولة بدون ترقية باقة",
    sealEn: "Included — no tier upgrade",
    revioAr: "مقصورة على باقة Growth ($69/mo)",
    revioEn: "Requires Growth tier ($69/mo)",
  },
  {
    featureAr: "وضع الكاشير أوفلاين",
    featureEn: "Offline cashier mode",
    sealAr: "شغال أوفلاين وبيتزامن تلقائي",
    sealEn: "Works offline & auto-syncs",
    revioAr: "غير متاح",
    revioEn: "Not available",
  },
  {
    featureAr: "إشعارات المحفظة بالعربي المصري",
    featureEn: "Egyptian Arabic wallet notifications",
    sealAr: "مدمجة مع كل ختم ونقطة ومكافأة",
    sealEn: "Built in (EN & Egyptian AR)",
    revioAr: "إنجليزي / ترجمة عامة",
    revioEn: "Generic templates",
  },
  {
    featureAr: "دعوة صديق على واتساب و Happy Hour",
    featureEn: "WhatsApp referrals & Happy Hour",
    sealAr: "مشمولين في كل الباقات",
    sealEn: "Included on every plan",
    revioAr: "غير متاح بنفس الباقة",
    revioEn: "Not included in Starter",
  },
  {
    featureAr: "طرق الدفع المحلية في مصر",
    featureEn: "Local Egyptian payments",
    sealAr: "Paymob (كارت) · إنستاباي · فودافون كاش",
    sealEn: "Paymob card · InstaPay · Vodafone Cash",
    revioAr: "دفع دولاري بالكارت فقط",
    revioEn: "USD card only",
  },
  {
    featureAr: "واجهة عربية أصلية (RTL)",
    featureEn: "Native Arabic (RTL)",
    sealAr: "نعم، عربي وإنجليزي بالكامل",
    sealEn: "Yes, full EN & AR RTL",
    revioAr: "إنجليزي بشكل أساسي",
    revioEn: "English-first",
  },
  {
    featureAr: "دعم فني بالعربي",
    featureEn: "Arabic support",
    sealAr: "دعم مباشر بالإيميل (عربي وإنجليزي)",
    sealEn: "Direct email support (AR & EN)",
    revioAr: "إيميل / دعم أجنبي",
    revioEn: "Email support",
  },
];

export default function ComparePage() {
  const { lang } = useLanguage();

  useEffect(() => {
    document.title =
      lang === "ar" ? "ليه سيل؟ — مقارنة مع Revio" : "Why Seal? — Compare vs Revio";
  }, [lang]);

  return (
    <div className="min-h-dvh bg-[#FBF8F4] text-[#1C1917] flex flex-col">
      <header className="bg-white border-b border-[#EAE4DC]">
        <div className="max-w-4xl mx-auto px-5 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2.5 min-h-[44px]">
            <SealMark className="w-8 h-8 rounded-[10px]" />
            <span className="font-display text-[19px] font-bold">
              {lang === "ar" ? "سيل" : "Seal"}
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <Link
              href="/login?mode=signup"
              className="hidden sm:inline-flex items-center min-h-[44px] px-4 rounded-full bg-[#A8532A] hover:bg-[#934621] text-white text-[13.5px] font-semibold transition-colors"
            >
              {lang === "ar" ? "ابدأ مجانًا" : "Start for free"}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-5 py-10 space-y-8">
        <div className="space-y-2.5">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F4EFE8] border border-[#EAE4DC] text-[12px] font-semibold text-[#8B411F]">
            {lang === "ar" ? "مقارنة شفافة" : "Honest comparison"}
          </span>
          <h1 className="font-display text-[28px] sm:text-[36px] font-bold tracking-[-0.02em]">
            {lang === "ar" ? "سيل مقابل Revio" : "Seal vs Revio"}
          </h1>
          <p className="text-[14px] text-[#57534E] leading-relaxed max-w-[60ch]">
            {lang === "ar" ? (
              <>
                آخر تحديث: ديسمبر 2026 — الأسعار من{" "}
                <bdi dir="ltr" className="font-medium">
                  reviocard.com
                </bdi>
                . في سيل كل المزايا في اختيار واحد من غير تقسيم باقات.
              </>
            ) : (
              "Last updated: Dec 2026 — Source: reviocard.com. Seal includes every feature in one flat plan with no feature gating."
            )}
          </p>
        </div>

        {/* Desktop & tablet table */}
        <div className="hidden sm:block bg-white rounded-[22px] border border-[#EAE4DC] overflow-hidden shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <div className="grid grid-cols-12 px-5 py-4 bg-[#F4EFE8]/70 border-b border-[#EAE4DC] text-[13px] font-bold">
            <span className="col-span-4">
              {lang === "ar" ? "الميزة" : "Feature"}
            </span>
            <span className="col-span-4 text-[#A8532A]">
              {lang === "ar" ? "سيل (Seal)" : "Seal"}
            </span>
            <span className="col-span-4 text-[#57534E]">Revio</span>
          </div>
          {ROWS.map((r) => (
            <div
              key={r.featureEn}
              className="grid grid-cols-12 px-5 py-4 border-b last:border-b-0 border-[#EAE4DC] text-[14px] gap-3 items-start"
            >
              <span className="col-span-4 font-medium text-[#1C1917]">
                {lang === "ar" ? r.featureAr : r.featureEn}
              </span>
              <span className="col-span-4 font-semibold text-[#1F7A4D]">
                {lang === "ar" ? r.sealAr : r.sealEn}
              </span>
              <span className="col-span-4 text-[#57534E]">
                {lang === "ar" ? r.revioAr : r.revioEn}
              </span>
            </div>
          ))}
        </div>

        {/* Mobile stacked cards (390px friendly, zero overflow) */}
        <div className="sm:hidden space-y-3">
          {ROWS.map((r) => (
            <div
              key={r.featureEn}
              className="bg-white rounded-[18px] border border-[#EAE4DC] p-4 space-y-2.5"
            >
              <p className="text-[14px] font-bold text-[#1C1917]">
                {lang === "ar" ? r.featureAr : r.featureEn}
              </p>
              <div className="grid grid-cols-1 gap-1.5 text-[13.5px]">
                <div className="flex items-start justify-between gap-3 rounded-[10px] bg-[#1F7A4D]/8 px-3 py-2">
                  <span className="font-bold text-[#A8532A] shrink-0">
                    {lang === "ar" ? "سيل" : "Seal"}
                  </span>
                  <span className="font-semibold text-[#1F7A4D] text-end">
                    {lang === "ar" ? r.sealAr : r.sealEn}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3 rounded-[10px] bg-[#FBF8F4] px-3 py-2">
                  <span className="font-medium text-[#57534E] shrink-0">
                    Revio
                  </span>
                  <span className="text-[#57534E] text-end">
                    {lang === "ar" ? r.revioAr : r.revioEn}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* CTA block */}
        <section className="bg-white rounded-[22px] border border-[#EAE4DC] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="space-y-1">
            <h2 className="font-display text-[21px] font-bold text-[#1C1917]">
              {lang === "ar"
                ? "جرّب سيل 14 يوم مجانًا"
                : "Try Seal free for 14 days"}
            </h2>
            <p className="text-[14px] text-[#57534E]">
              {lang === "ar"
                ? "بدون كارت وبدون التزام — كل المزايا متاحة من أول يوم."
                : "No card required — every feature unlocked from day one."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/login?mode=signup"
              className="inline-flex items-center justify-center min-h-[46px] px-6 rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[14.5px] font-semibold transition-colors"
            >
              {lang === "ar" ? "ابدأ مجانًا" : "Start for free"}
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] hover:bg-[#F4EFE8] text-[#1C1917] text-[14.5px] font-semibold transition-colors"
            >
              {lang === "ar" ? "شوف الباقات" : "View pricing"}
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
