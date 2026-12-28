"use client";

import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";

const ROWS = [
  {
    featureAr: "السعر بالجنيه المصري",
    featureEn: "Pricing in EGP",
    stamp: "399 ج.م / شهريًا",
    competitor: "$29 / month (~1,450 ج.م)",
  },
  {
    featureAr: "تجربة مجانية",
    featureEn: "Free trial",
    stamp: "14 يوم مجانًا بدون كارت",
    competitor: "لا يوجد (باقة محدودة 50 عضو)",
  },
  {
    featureAr: "عربي أصلي (RTL)",
    featureEn: "Native Arabic (RTL)",
    stamp: "نعم، عربي مصري بالكامل",
    competitor: "إنجليزي فقط",
  },
  {
    featureAr: "رسائل واتساب بدل الإيميل",
    featureEn: "WhatsApp instead of email",
    stamp: "مباشر من واتساب المحل",
    competitor: "إيميلات فقط",
  },
  {
    featureAr: "دعم فني بالعربي",
    featureEn: "Arabic support",
    stamp: "دعم مباشر على واتساب",
    competitor: "إيميل بالإنجليزي",
  },
];

export default function ComparePage() {
  const { lang } = useLanguage();

  return (
    <div className="min-h-dvh bg-[#FBF8F4] text-[#1C1917]">
      <header className="max-w-4xl mx-auto px-5 h-16 flex items-center justify-between border-b border-[#EAE4DC]">
        <Link href="/" className="font-display text-[20px] font-bold">
          {lang === "ar" ? "سيل كاردز" : "Seal Cards"}
        </Link>
        <LanguageToggle />
      </header>

      <main className="max-w-4xl mx-auto px-5 py-10 space-y-6">
        <div className="space-y-2">
          <h1 className="font-display text-[28px] font-bold">
            {lang === "ar" ? "ليه سيل كاردز؟" : "Why Seal Cards?"}
          </h1>
          <p className="text-[13px] text-[#57534E]">
            {lang === "ar"
              ? "آخر تحديث: ديسمبر 2026 — المصدر: reviocard.com"
              : "Last updated: Dec 2026 — Source: reviocard.com"}
          </p>
        </div>

        <div className="bg-white rounded-[22px] border border-[#EAE4DC] overflow-hidden">
          <div className="grid grid-cols-3 p-4 bg-[#FBF8F4] border-b border-[#EAE4DC] text-[13px] font-bold">
            <span>{lang === "ar" ? "الميزة" : "Feature"}</span>
            <span className="text-[#A8532A]">{lang === "ar" ? "سيل كاردز" : "Seal Cards"}</span>
            <span className="text-[#57534E]">Revio</span>
          </div>
          {ROWS.map((r) => (
            <div
              key={r.featureEn}
              className="grid grid-cols-3 p-4 border-b last:border-b-0 border-[#EAE4DC] text-[14px] gap-2"
            >
              <span className="font-medium">
                {lang === "ar" ? r.featureAr : r.featureEn}
              </span>
              <span className="font-semibold text-[#1C1917]">{r.stamp}</span>
              <span className="text-[#57534E]">{r.competitor}</span>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
