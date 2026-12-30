"use client";

import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { PricingBillingSelector } from "@/components/PlanCard";

const copy = {
  en: {
    brand: "Seal",
    signIn: "Sign in",
    badge: "14-day free trial, no card required",
    title: "Simple pricing in EGP",
    subtitle:
      "Every plan includes the exact same features. Just choose how you want to pay.",
  },
  ar: {
    brand: "سيل",
    signIn: "دخول",
    badge: "تجربة 14 يوم مجانًا، من غير كارت",
    title: "أسعار واضحة بالجنيه المصري",
    subtitle:
      "كل الاختيارات فيها نفس المميزات بالظبط. اختار بس طريقة الدفع اللي تناسبك.",
  },
} as const;

export default function PricingPage() {
  const { lang } = useLanguage();
  const t = copy[lang];

  return (
    <div className="min-h-dvh bg-[#FBF8F4] text-[#1C1917]">
      <header className="sticky top-0 z-20 bg-[#FBF8F4] border-b border-[#EAE4DC]">
        <div className="max-w-5xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="font-display text-[20px] font-bold">
            {t.brand}
          </Link>
          <div className="flex items-center gap-3">
            <LanguageToggle />
            <Link
              href="/login"
              className="h-11 px-4 inline-flex items-center rounded-full bg-[#A8532A] hover:bg-[#934621] text-white text-[13px] font-semibold transition-colors"
            >
              {t.signIn}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 md:px-8 pt-10 md:pt-14 pb-16 space-y-8">
        <div className="max-w-2xl space-y-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#A8532A]/10 text-[#8B411F] text-[13px] font-semibold">
            {t.badge}
          </span>
          <h1 className="font-display text-[32px] md:text-[38px] font-bold leading-[1.25] pb-1">
            {t.title}
          </h1>
          <p className="text-[16px] md:text-[17px] text-[#57534E] leading-[1.6]">
            {t.subtitle}
          </p>
        </div>

        <PricingBillingSelector lang={lang} />
      </main>
    </div>
  );
}
