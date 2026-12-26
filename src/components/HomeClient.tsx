"use client";

import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { PLANS } from "@/lib/plans";

const copy = {
  en: {
    brand: "Stamp",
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
    footer: "Stamp — Built for cafés, bakeries & local shops.",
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
    brand: "ستامب",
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
    footer: "ستامب — للكافيهات والمحلات",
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

  return (
    <div className="min-h-dvh flex flex-col bg-[#FBF8F4] text-[#1C1917]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-20 backdrop-blur-md bg-[#FBF8F4]/85 border-b border-[#EAE4DC]/80">
        <div className="max-w-5xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <span className="w-9 h-9 rounded-[11px] bg-[#A8532A] text-white flex items-center justify-center shadow-[0_2px_8px_rgba(168,83,42,0.28)]">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 20h14" />
                <path d="M7 16h10l-1-5H8z" />
                <path d="M10 11V7a2 2 0 1 1 4 0v4" />
              </svg>
            </span>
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

      {/* Hero Section */}
      <main className="flex-1">
        <section className="max-w-5xl mx-auto px-5 md:px-8 pt-12 pb-16 md:pt-20 md:pb-24 grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 items-center">
          <div className="md:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#EAE4DC] text-[13px] font-medium text-[#57534E] shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
              <span className="w-2 h-2 rounded-full bg-[#B08A3E]" />
              <span>{t.badge}</span>
            </div>

            <h1 className="font-display text-[32px] sm:text-[40px] md:text-[44px] font-bold leading-[1.2] tracking-[-0.02em] text-[#1C1917]">
              {t.heroTitle}
            </h1>

            <p className="text-[16px] sm:text-[17px] text-[#57534E] leading-[1.7] max-w-xl">
              {t.heroDesc}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/login"
                className="inline-flex items-center justify-center h-[52px] px-7 rounded-[14px] bg-[#A8532A] text-white text-[16px] font-semibold shadow-[0_4px_14px_rgba(168,83,42,0.28)] hover:bg-[#934621] transition-all"
              >
                {t.ctaPrimary}
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center h-[52px] px-6 rounded-[14px] bg-white border border-[#EAE4DC] text-[#1C1917] text-[15px] font-medium hover:border-[#A8532A]/40 transition-colors"
              >
                {t.ctaSecondary}
              </a>
            </div>
          </div>

          {/* Loyalty Card Visual Preview */}
          <div className="md:col-span-5">
            <div className="relative mx-auto max-w-[360px] bg-white rounded-[24px] p-6 border border-[#EAE4DC] shadow-[0_12px_36px_rgba(28,25,23,0.08)]">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <p className="text-[12px] font-medium uppercase tracking-wider text-[#B08A3E]">
                    {t.previewTag}
                  </p>
                  <h2 className="font-display text-[20px] font-bold text-[#1C1917]">
                    {t.previewShop}
                  </h2>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#FBF8F4] border border-[#EAE4DC] text-[12px] font-semibold text-[#1C1917] tabular-nums">
                  {t.previewProgress}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-3 mb-5">
                {Array.from({ length: 8 }).map((_, idx) => {
                  const filled = idx < 6;
                  return (
                    <div
                      key={idx}
                      className={`aspect-square rounded-[14px] flex items-center justify-center border transition-transform ${
                        filled
                          ? "bg-[#A8532A] border-[#A8532A] text-white shadow-[0_2px_8px_rgba(168,83,42,0.22)]"
                          : "bg-[#FBF8F4] border-dashed border-[#EAE4DC] text-[#57534E]/40"
                      }`}
                    >
                      {filled ? (
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      ) : (
                        <span className="text-[12px] font-semibold tabular-nums">
                          {idx + 1}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[#EAE4DC] flex items-center justify-between text-[13px] text-[#57534E]">
                <span>{t.previewReward}</span>
                <span className="w-2.5 h-2.5 rounded-full bg-[#B08A3E]" />
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="border-t border-[#EAE4DC] bg-white/60 py-14 md:py-20"
        >
          <div className="max-w-5xl mx-auto px-5 md:px-8">
            <div className="max-w-xl mb-10">
              <h2 className="font-display text-[26px] md:text-[30px] font-bold text-[#1C1917] mb-2">
                {t.howTitle}
              </h2>
              <p className="text-[15px] text-[#57534E]">{t.howSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {t.steps.map((step) => (
                <div
                  key={step.num}
                  className="bg-white rounded-[20px] p-6 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.04)]"
                >
                  <span className="inline-block font-display text-[13px] font-bold text-[#A8532A] bg-[#FBF8F4] border border-[#EAE4DC] px-2.5 py-1 rounded-lg mb-4 tabular-nums">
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
        <section id="pricing" className="py-14 md:py-20 border-t border-[#EAE4DC]">
          <div className="max-w-5xl mx-auto px-5 md:px-8">
            <div className="max-w-xl mb-10">
              <h2 className="font-display text-[26px] md:text-[30px] font-bold text-[#1C1917] mb-2">
                {t.pricingTitle}
              </h2>
              <p className="text-[15px] text-[#57534E]">{t.pricingSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {PLANS.map((plan) => {
                const name = lang === "ar" ? plan.nameAr : plan.nameEn;
                const badge = lang === "ar" ? plan.badgeAr : plan.badgeEn;
                const desc = lang === "ar" ? plan.descAr : plan.descEn;
                const features = lang === "ar" ? plan.featuresAr : plan.featuresEn;
                const cta = lang === "ar" ? plan.ctaAr : plan.ctaEn;
                const price = lang === "ar" ? plan.priceLabelAr : plan.priceLabelEn;

                return (
                  <div
                    key={plan.id}
                    className={`rounded-[22px] p-6 border flex flex-col justify-between ${
                      plan.highlight
                        ? "bg-white border-[#A8532A] shadow-[0_8px_28px_rgba(168,83,42,0.12)]"
                        : "bg-white border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.04)]"
                    }`}
                  >
                    <div>
                      <h3 className="font-display text-[18px] font-bold text-[#1C1917]">
                        {name}
                      </h3>
                      {badge && (
                        <p className="mt-1 text-[12px] font-semibold text-[#A8532A]">
                          {badge}
                        </p>
                      )}
                      <p className="mt-2 text-[14px] text-[#57534E]">{desc}</p>
                      <ul className="mt-5 space-y-2.5 text-[14px] text-[#1C1917]">
                        {features.map((f) => (
                          <li key={f} className="flex items-center gap-2">
                            <span className="text-[#A8532A] font-bold">✓</span>
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-6 space-y-2">
                      <Link
                        href="/login"
                        className={`w-full h-[46px] rounded-[12px] inline-flex items-center justify-center text-[14px] font-semibold transition-colors ${
                          plan.highlight
                            ? "bg-[#A8532A] hover:bg-[#934621] text-white"
                            : "bg-[#FBF8F4] hover:bg-[#EAE4DC]/60 text-[#1C1917] border border-[#EAE4DC]"
                        }`}
                      >
                        {cta}
                      </Link>
                      <p className="text-center text-[12px] font-medium text-[#57534E]">
                        {price}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#EAE4DC] py-6 px-5 md:px-8">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#57534E]">
          <span>{t.footer}</span>
          <span>© {new Date().getFullYear()} {t.brand}</span>
        </div>
      </footer>
    </div>
  );
}
