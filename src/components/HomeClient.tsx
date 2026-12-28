"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { PLANS, PLAN_FEATURES } from "@/lib/plans";
import { PlanCard } from "@/components/PlanCard";
import { SealMark } from "@/components/SealMark";
import { LandingHero } from "@/components/LandingHero";

const copy = {
  en: {
    brand: "Seal",
    signIn: "Sign in",
    getStarted: "Get started",
    badge: "No app required · Ready in 2 minutes",
    heroTitle: "Digital loyalty cards for your shop, right in your customer’s pocket.",
    heroDesc:
      "Ditch the paper punch cards. Customers scan your counter QR, enter their name and phone, and collect stamps effortlessly.",
    ctaPrimary: "Start for free",
    ctaSecondary: "See how it works",
    previewShop: "Roast & Co.",
    previewTag: "Coffee Loyalty",
    previewProgress: "6 of 8 stamps",
    previewReward: "2 more stamps for a free coffee",
    howTitle: "How it works",
    howSubtitle: "Three simple steps from setup to your first loyal regular.",
    steps: [
      {
        num: "01",
        title: "Create your card",
        desc: "Set your shop name, stamp goal, and reward in under two minutes.",
      },
      {
        num: "02",
        title: "Print your counter QR",
        desc: "Place the QR stand at checkout. Customers scan and join with zero app downloads.",
      },
      {
        num: "03",
        title: "Stamp & reward",
        desc: "Your staff scans or searches the customer to add a stamp and redeem rewards.",
      },
    ],
    footer: "Seal — Built for cafés, bakeries & local shops.",
    closeTitle: "Put a card in your customer's wallet today.",
    closeSub: "Free for 14 days, no card required. Your first card takes two minutes.",
    footerProduct: "Product",
    footerStart: "Get started",
    footerLegal: "Legal",
    footerHow: "How it works",
    footerPricing: "Pricing",
    footerSignIn: "Sign in",
    footerPrivacy: "Privacy",
    footerTerms: "Terms",
    higherPlans: "Only on higher plans",
    pricingTitle: "Simple, transparent pricing",
    pricingSubtitle: "Start free and upgrade as your regular customers grow.",
    plans: [
      {
        name: "Free",
        price: "0 EGP",
        period: "/month",
        desc: "Perfect for trying out digital loyalty.",
        features: ["Up to 50 members", "Web card now — Apple Wallet coming", "1 staff login", "Counter QR stand"],
        cta: "Start free",
        highlight: false,
      },
      {
        name: "Starter",
        price: "399 EGP",
        period: "/month",
        desc: "Everything you need for a busy shop.",
        features: ["Unlimited members", "Custom shop colors & icon", "Up to 10 staff logins", "21-day lapsed alerts"],
        cta: "Get Starter",
        highlight: true,
      },
      {
        name: "Pro",
        price: "899 EGP",
        period: "/month",
        desc: "Automated marketing & lock-screen offers.",
        features: ["Everything in Starter", "Location proximity alerts", "Google Review booster", "Priority support"],
        cta: "Get Pro",
        highlight: false,
      },
    ],
  },
  ar: {
    brand: "سيل",
    signIn: "دخول",
    getStarted: "ابدأ مجانًا",
    badge: "بدون تطبيق · جاهز في دقيقتين",
    heroTitle: "كارت ولاء لمحلك، في محفظة الزبون.",
    heroDesc:
      "بدون تطبيق، وبدون ورق. الزبون بيمسح كود، بيكتب اسمه ورقمه، والكارت بيبقى معاه على طول.",
    ctaPrimary: "ابدأ مجانًا",
    ctaSecondary: "شوف بيشتغل إزاي",
    previewShop: "روست آند كو",
    previewTag: "كارت القهوة",
    previewProgress: "٦ من ٨ أختام",
    previewReward: "فاضل ختمان وتاخد قهوتك مجانًا",
    howTitle: "بيشتغل إزاي؟",
    howSubtitle: "٣ خطوات بسيطة من التجهيز لأول عميل دايم.",
    steps: [
      {
        num: "01",
        title: "صمّم كارتك",
        desc: "اكتب اسم محلك، عدد الأختام المطلوبة، والمكافأة في أقل من دقيقتين.",
      },
      {
        num: "02",
        title: "اطبع كود الكاشير",
        desc: "حط الكود عند الكاشير. الزبون بيمسحه ويسجل بدون ما ينزل أي تطبيق.",
      },
      {
        num: "03",
        title: "اختم وكافئ",
        desc: "الموظف بيمسح كارت الزبون أو يبحث برقمه ويضيف الختم في ثانية.",
      },
    ],
    footer: "سيل — للكافيهات والمحلات",
    closeTitle: "حط كارت في محفظة عميلك النهاردة.",
    closeSub: "١٤ يوم مجانًا، من غير كارت. أول كارت بياخد دقيقتين.",
    footerProduct: "الموقع",
    footerStart: "ابدأ",
    footerLegal: "قانوني",
    footerHow: "بيشتغل إزاي؟",
    footerPricing: "الباقات",
    footerSignIn: "دخول",
    footerPrivacy: "الخصوصية",
    footerTerms: "الشروط",
    higherPlans: "في الباقات الأعلى بس",
    pricingTitle: "باقات واضحة وبسيطة",
    pricingSubtitle: "ابدأ مجانًا وكبّر باقتك مع زيادة زباينك.",
    plans: [
      {
        name: "المجانية",
        price: "٠ ج.م",
        period: "/شهريًا",
        desc: "مناسبة لتجربة كارت الولاء الرقمي.",
        features: ["حتى ٥٠ عضو", "كارت ويب دلوقتي — Apple Wallet قريبًا", "حساب موظف واحد", "كود QR للكاشير"],
        cta: "ابدأ مجانًا",
        highlight: false,
      },
      {
        name: "الأساسية",
        price: "٣٩٩ ج.م",
        period: "/شهريًا",
        desc: "كل اللي محتاجه لمحل شغال يوميًا.",
        features: ["أعضاء غير محدودين", "ألوان وأيقونة محلك", "حتى ١٠ موظفين", "تنبيهات الغايبين ٢١ يوم"],
        cta: "اشترك الآن",
        highlight: true,
      },
      {
        name: "الاحترافية",
        price: "٨٩٩ ج.م",
        period: "/شهريًا",
        desc: "تسويق تلقائي وإشعارات على شاشة القفل.",
        features: ["كل مميزات الأساسية", "إشعارات القرب من المحل", "رابط تقييم Google Maps", "دعم فني أولوية"],
        cta: "اشترك الآن",
        highlight: false,
      },
    ],
  },
} as const;

export function HomeClient() {
  const { lang } = useLanguage();
  const t = copy[lang];

  // The pinned bar is a stand-in for the hero's own buttons, so it only appears
  // once they have scrolled away. Showing it earlier just says "Start for free"
  // twice in one screen and covers the card.
  const [ctaOffscreen, setCtaOffscreen] = useState(false);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const el = document.getElementById("hero-cta");
      if (!el) return;
      const top = el.getBoundingClientRect().bottom;
      setCtaOffscreen(top < 56);
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className="min-h-dvh flex flex-col bg-[#F1F3F5] text-[#1C1917]">
      {/* Top Navigation */}
      {/* The header floats as a white card on the grey page, the way Revio's
          does: white surfaces on a pale cool grey read as deliberate, where the
          same page in pure white reads as blank. */}
      <div className="sticky top-0 z-20 px-3 pt-3 md:px-5 md:pt-4">
      <header className="max-w-5xl mx-auto rounded-[16px] bg-white border border-[#E4E7EB] shadow-[0_1px_2px_rgba(16,24,40,0.05),0_8px_24px_rgba(16,24,40,0.07)]">
        <div className="px-4 md:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <SealMark className="w-9 h-9 rounded-[11px]" />
            <span className="font-display text-[20px] font-bold tracking-[-0.01em] text-[#1C1917]">
              {t.brand}
            </span>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <LanguageToggle />
            <Link
              href="/login"
              className="h-9 px-3.5 inline-flex items-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
            >
              {t.signIn}
            </Link>
            <Link
              href="/login"
              className="hidden sm:inline-flex h-9 px-4 items-center rounded-full bg-[#A8532A] text-white text-[14px] font-semibold shadow-[0_1px_2px_rgba(168,83,42,0.25)] hover:bg-[#934621] transition-colors"
            >
              {t.getStarted}
            </Link>
          </div>
        </div>
      </header>
      </div>

      <main className="flex-1">
        {/* Hero: the promise, and one phone holding the real pass */}
        <LandingHero />

        {/* How it works */}
        <section
          id="how-it-works"
          className="bg-white border-y border-[#E4E7EB] py-16 md:py-24"
        >
          <div className="max-w-5xl mx-auto px-5 md:px-8">
            <div className="max-w-2xl mb-10 md:mb-12">
              <h2 className="font-display text-[28px] md:text-[38px] font-bold tracking-[-0.02em] text-[#1C1917] mb-3">
                {t.howTitle}
              </h2>
              <p className="text-[16px] md:text-[18px] text-[#57534E]">{t.howSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {t.steps.map((step) => (
                <div
                  key={step.num}
                  className="bg-white rounded-[20px] p-6 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.04)]"
                >
                  <span className="inline-block font-display text-[13px] font-bold text-[#A8532A] bg-white border border-[#EAE4DC] px-2.5 py-1 rounded-lg mb-4 tabular-nums">
                    {step.num}
                  </span>
                  <h3 className="font-display text-[18px] font-semibold text-[#1C1917] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-[14px] text-[#57534E] leading-[1.65]">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="py-16 md:py-24">
          <div className="max-w-5xl mx-auto px-5 md:px-8">
            <div className="max-w-2xl mb-10 md:mb-12">
              <h2 className="font-display text-[28px] md:text-[38px] font-bold tracking-[-0.02em] text-[#1C1917] mb-3">
                {t.pricingTitle}
              </h2>
              <p className="text-[16px] md:text-[18px] text-[#57534E]">{t.pricingSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {PLANS.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  lang={lang}
                  showExcluded={false}
                  ctaHref={plan.id === "trial" ? "/login" : `/login?plan=${plan.id}`}
                />
              ))}
            </div>

            {/* What a plan does not have belongs in one place, not repeated as a
                wall of crosses inside every card. */}
            <div className="mt-8 rounded-[16px] border border-[#E4E7EB] bg-white px-5 py-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#A8A29E] mb-2.5">
                {t.higherPlans}
              </p>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13.5px] text-[#57534E]">
                {PLAN_FEATURES.filter((row) => !PLANS[0].includes.includes(row.key)).map((row) => (
                  <li key={row.key} className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="text-[#A8532A]">+</span>
                    {lang === "ar" ? row.labelAr : row.labelEn}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* The end of the page still has somewhere to go. */}
        <section className="bg-[#1C1917] text-white py-16 md:py-24">
          <div className="max-w-5xl mx-auto px-5 md:px-8 flex flex-col md:flex-row md:items-end md:justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="font-display text-[28px] md:text-[38px] font-bold tracking-[-0.02em] leading-[1.1]">
                {t.closeTitle}
              </h2>
              <p className="mt-3 text-[16px] md:text-[18px] text-white/70 leading-[1.6]">
                {t.closeSub}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className="inline-flex items-center justify-center h-[50px] px-7 rounded-[14px] bg-[#A8532A] text-white text-[16px] font-semibold hover:bg-[#934621] transition-colors"
              >
                {t.ctaPrimary}
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center h-[50px] px-6 rounded-[14px] border border-white/25 text-white text-[15px] font-medium hover:border-white/50 transition-colors"
              >
                {t.ctaSecondary}
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* On a phone the call to action stays reachable: a pinned bar with the
          secondary action beside the primary one. */}
      <div
        className={`md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E4E7EB] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center gap-2.5 transition-transform duration-300 ${
          ctaOffscreen ? "translate-y-0" : "translate-y-full"
        }`}
        aria-hidden={!ctaOffscreen}
      >
        <a
          href="#how-it-works"
          className="inline-flex flex-1 items-center justify-center h-11 rounded-[12px] bg-white border border-[#E4E7EB] text-[#1C1917] text-[15px] font-medium"
        >
          {t.ctaSecondary}
        </a>
        <Link
          href="/login"
          className="inline-flex flex-[1.2] items-center justify-center h-11 rounded-[12px] bg-[#A8532A] text-white text-[15px] font-semibold shadow-[0_4px_14px_rgba(168,83,42,0.24)]"
        >
          {t.ctaPrimary}
        </Link>
      </div>

      <footer className="bg-white border-t border-[#E4E7EB] px-5 md:px-8 pt-12 md:pt-16 pb-28 md:pb-10">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-10">
            <div className="col-span-2 md:col-span-1">
              <div className="inline-flex items-center gap-2.5">
                <SealMark className="w-8 h-8 rounded-[10px]" />
                <span className="font-display text-[18px] font-bold text-[#1C1917]">{t.brand}</span>
              </div>
              <p className="mt-3 text-[13.5px] text-[#57534E] leading-[1.6] max-w-[22ch]">
                {t.footer}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#A8A29E] mb-3">
                {t.footerProduct}
              </p>
              <ul className="space-y-2.5 text-[13.5px]">
                <li><a href="#how-it-works" className="text-[#57534E] hover:text-[#1C1917] transition-colors">{t.footerHow}</a></li>
                <li><a href="#pricing" className="text-[#57534E] hover:text-[#1C1917] transition-colors">{t.footerPricing}</a></li>
                <li><Link href="/login" className="text-[#57534E] hover:text-[#1C1917] transition-colors">{t.footerSignIn}</Link></li>
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#A8A29E] mb-3">
                {t.footerStart}
              </p>
              <ul className="space-y-2.5 text-[13.5px]">
                <li><Link href="/login" className="text-[#57534E] hover:text-[#1C1917] transition-colors">{t.ctaPrimary}</Link></li>
                <li><Link href="/pricing" className="text-[#57534E] hover:text-[#1C1917] transition-colors">{t.footerPricing}</Link></li>
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#A8A29E] mb-3">
                {t.footerLegal}
              </p>
              <ul className="space-y-2.5 text-[13.5px]">
                <li><Link href="/privacy" className="text-[#57534E] hover:text-[#1C1917] transition-colors">{t.footerPrivacy}</Link></li>
                <li><Link href="/terms" className="text-[#57534E] hover:text-[#1C1917] transition-colors">{t.footerTerms}</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#EAE4DC] flex items-center justify-between gap-4">
            <span className="text-[13px] text-[#8A817A]">© {new Date().getFullYear()} {t.brand}</span>
            <LanguageToggle />
          </div>
        </div>
      </footer>
    </div>
  );
}
