"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { PricingBillingSelector } from "@/components/PlanCard";
import { SealMark } from "@/components/SealMark";
import { LandingHero } from "@/components/LandingHero";
import { qrSvgFor } from "@/lib/qr-svg";

const DEMO_CARD_PATH = "/c/R_KIsgX9t-8QFsxC";
const DEMO_CARD_URL = "https://seal-eg.vercel.app/c/R_KIsgX9t-8QFsxC";
const DEMO_JOIN_PATH = "/j/seal-wallet-test";

const SUPPORT_WA_DIGITS = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "").replace(
  /\D/g,
  ""
);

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
    demoBadge: "Live demo · Seal Test Cafe",
    demoTitle: "Try a live card on your phone",
    demoSubtitle:
      "Scan this QR with your phone camera or tap below to open a real loyalty card you can save to Apple Wallet or Google Wallet.",
    demoOpen: "Open live card",
    demoJoin: "Try joining as a customer",
    demoQrAlt: "QR code to open the Seal Test Cafe live demo loyalty card",
    demoQrCaption: "Scan with iPhone or Android",
    demoNotes: [
      "Real Apple Wallet & Google Wallet pass",
      "Updates automatically when stamped",
      "Safe sandbox — Seal Test Cafe",
    ],
    faqTitle: "Frequently asked questions",
    faqSubtitle: "Everything a shop owner usually asks before launching.",
    faqs: [
      {
        q: "Do I need special hardware or a POS integration?",
        a: "No. Seal runs in the browser on any phone, tablet, or laptop you already have at the counter. You can be live in about five minutes.",
      },
      {
        q: "Does it work on both iPhone and Android without an app?",
        a: "Yes. Customers save their card directly to Apple Wallet or Google Wallet — no app download required, and the balance updates live after every visit.",
      },
      {
        q: "What happens if the café's Wi-Fi drops?",
        a: "The staff screen works offline using your device storage. Cashiers can keep searching members and adding stamps, and everything syncs automatically once you're back online.",
      },
      {
        q: "Stamps vs points — can I add rewards along the way?",
        a: "Yes. Choose stamps or points (or let customers pick), and add a multi-tier reward ladder. Mid-ladder gifts can be handed over once per cycle without resetting the card.",
      },
      {
        q: "What happens after the 14-day free trial ends?",
        a: "You get a 3-day grace period and zero customer data is ever deleted. Renew anytime via Paymob card, InstaPay, or Vodafone Cash — all features stay included.",
      },
      {
        q: "Can I send messages to customers' lock screens?",
        a: "Yes. Send broadcasts to all members, lapsed visitors (21+ days away), or customers close to a reward — plus automated comeback nudges through their wallet pass.",
      },
    ],
    footer: "Seal — Built for cafés, bakeries & local shops.",
    closeTitle: "Two ways to go live",
    closeSub: "Free for 14 days, no card required. Pick the path that fits your team.",
    diyTitle: "Set it up yourself in 5 minutes",
    diyDesc:
      "Design your card, pick stamps or points, print your counter QR, and start welcoming members right away.",
    diyCta: "Start for free",
    assistedTitle: "We set it up with you",
    assistedDesc:
      "Send us your logo, menu rewards, and colors — we configure your card and wallet passes with you so you launch today.",
    assistedCta: "Request setup help",
    assistedCtaWa: "Message us on WhatsApp",
    assistedWaText: "Hi Seal team, I'd like help setting up a digital loyalty card for my shop.",
    footerProduct: "Product",
    footerStart: "Get started",
    footerLegal: "Legal",
    footerHow: "How it works",
    footerDemo: "Live demo",
    footerPricing: "Pricing",
    footerFaq: "FAQ",
    footerCompare: "Compare vs Revio",
    footerSignIn: "Sign in",
    footerPrivacy: "Privacy",
    footerTerms: "Terms",
    pricingTitle: "Simple, transparent pricing",
    pricingSubtitle:
      "Every plan includes the full product — just pick how you want to pay.",
    skipToContent: "Skip to main content",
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
    demoBadge: "تجربة حية · Seal Test Cafe",
    demoTitle: "جرّب كارت حي على موبايلك دلوقتي",
    demoSubtitle:
      "امسح الكود بكاميرا الموبايل أو دوس تحت عشان تفتح كارت حقيقي وتضيفه على Apple Wallet أو Google Wallet.",
    demoOpen: "افتح الكارت التجريبي",
    demoJoin: "جرّب التسجيل كعميل",
    demoQrAlt: "كود QR لفتح الكارت التجريبي لكافيه Seal Test Cafe",
    demoQrCaption: "امسح بـ iPhone أو Android",
    demoNotes: [
      "كارت حقيقي على Apple Wallet و Google Wallet",
      "بيتحدّث تلقائي مع كل ختم",
      "بيئة تجربة آمنة — Seal Test Cafe",
    ],
    faqTitle: "الأسئلة الشائعة",
    faqSubtitle: "إجابات سريعة على أكتر أسئلة أصحاب الكافيهات والمحلات.",
    faqs: [
      {
        q: "هل أحتاج أجهزة مخصوصة أو ربط مع السيستم (POS)؟",
        a: "لأ خالص. سيل بيشتغل من المتصفح على أي موبايل أو تابلت أو لابتوب عندك على الكاشير، وتقدر تطلع لايف في ٥ دقايق.",
      },
      {
        q: "هل بيشتغل على آيفون وأندرويد من غير تطبيق؟",
        a: "أيوه. العميل بيحفظ الكارت على طول جوه Apple Wallet أو Google Wallet من غير ما يحمّل أي تطبيق، والرصيد بيتحدّث تلقائي بعد كل زيارة.",
      },
      {
        q: "إيه اللي بيحصل لو النت قطع في الكافيه؟",
        a: "شاشة الموظفين شغالة أوفلاين من ذاكرة الجهاز. الكاشير يكمّل بحث وإضافة أختام عادي، وأول ما النت يرجع كله بيتزامن لوحده.",
      },
      {
        q: "أختام ولا نقاط — وهل أقدر أحط هدايا في النص؟",
        a: "أيوه. اختار أختام أو نقاط (أو سيب العميل يختار)، وضيف سلم مكافآت متعدد المراحل. هدايا نص السلم بتتسلّم مرة واحدة في الدورة من غير ما الكارت يصفر.",
      },
      {
        q: "إيه اللي بيحصل بعد ما الـ ١٤ يوم المجانيين يخلصوا؟",
        a: "ليك فترة سماح ٣ أيام ومفيش أي بيانات عملاء بتتمسح أبداً. تقدر تجدد في أي وقت بالكارت (Paymob) أو إنستاباي أو فودافون كاش — وكل المزايا موجودة.",
      },
      {
        q: "هل أقدر أبعت رسائل على شاشة قفل العملاء؟",
        a: "أيوه. ابعت رسالة لكل العملاء، أو اللي غايبين ٢١ يوم أو أكتر، أو القريبين من المكافأة — مع رسائل رجوع تلقائية من خلال المحفظة.",
      },
    ],
    footer: "سيل — للكافيهات والمحلات",
    closeTitle: "طريقتين عشان تبدأ لايف",
    closeSub: "١٤ يوم مجانًا، من غير كارت. اختار الطريقة الأريح ليك.",
    diyTitle: "ابدأ لوحدك في 5 دقايق",
    diyDesc:
      "صمّم كارتك، اختار أختام أو نقاط، اطبع كود الكاشير، وابدأ استقبل عملاءك على طول.",
    diyCta: "ابدأ مجانًا",
    assistedTitle: "نجهّزهولك وإحنا معاك",
    assistedDesc:
      "ابعتلنا اللوجو والمكافآت وألوان محلك — وهنجهّزلك الكارت ومحفظة Apple و Google معاك عشان تبدأ النهاردة.",
    assistedCta: "اطلب مساعدة في التجهيز",
    assistedCtaWa: "كلّمنا على واتساب",
    assistedWaText: "أهلاً فريق سيل، عايز مساعدة في تجهيز كارت ولاء رقمي لمحلي.",
    footerProduct: "الموقع",
    footerStart: "ابدأ",
    footerLegal: "قانوني",
    footerHow: "بيشتغل إزاي؟",
    footerDemo: "جرّب كارت حي",
    footerPricing: "الباقات",
    footerFaq: "الأسئلة الشائعة",
    footerCompare: "مقارنة مع Revio",
    footerSignIn: "دخول",
    footerPrivacy: "الخصوصية",
    footerTerms: "الشروط",
    pricingTitle: "باقات واضحة وبسيطة",
    pricingSubtitle:
      "كل الاختيارات فيها المنتج بالكامل — اختار بس طريقة الدفع اللي تناسبك.",
    skipToContent: "تخطّي للمحتوى الرئيسي",
  },
} as const;

export function HomeClient() {
  const { lang } = useLanguage();
  const t = copy[lang];
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const demoQrSvg = useMemo(
    () => qrSvgFor(DEMO_CARD_URL, { margin: 1 }),
    []
  );

  const assistedHref = SUPPORT_WA_DIGITS
    ? `https://wa.me/${SUPPORT_WA_DIGITS}?text=${encodeURIComponent(t.assistedWaText)}`
    : "/login?mode=signup&setup=assisted";

  // The pinned bar is a stand-in for the hero's own buttons, so it only appears
  // once they have scrolled away. Showing it earlier just says "Start for free"
  // twice in one screen and covers the card.
  const [ctaOffscreen, setCtaOffscreen] = useState(false);

  useEffect(() => {
    document.title =
      lang === "ar"
        ? "سيل — بطاقات ولاء رقمية لمحلك"
        : "Seal — Digital Loyalty Cards for Your Shop";
  }, [lang]);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const heroEl = document.getElementById("hero-cta");
      const closeEl = document.getElementById("close-cta");
      if (!heroEl) return;
      const heroPast = heroEl.getBoundingClientRect().bottom < 56;
      const closeVisible = closeEl
        ? closeEl.getBoundingClientRect().top < window.innerHeight &&
          closeEl.getBoundingClientRect().bottom > 0
        : false;
      setCtaOffscreen(heroPast && !closeVisible);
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
    <div className="min-h-dvh flex flex-col bg-[#FBF8F4] text-[#1C1917]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:px-4 focus:py-3 focus:rounded-[12px] focus:bg-[#1C1917] focus:text-white focus:text-[14px] focus:font-semibold"
      >
        {t.skipToContent}
      </a>
      {/* Top Navigation */}
      <div className="sticky top-0 z-20 px-3 pt-3 md:px-5 md:pt-4">
      <header className="max-w-5xl mx-auto rounded-[16px] bg-white border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.05),0_8px_24px_rgba(28,25,23,0.07)]">
        <div className="px-4 md:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 min-h-[44px] group">
            <SealMark className="w-9 h-9 rounded-[11px]" priority />
            <span className="font-display text-[20px] font-bold tracking-[-0.01em] text-[#1C1917]">
              {t.brand}
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageToggle />
            <Link
              href="/login"
              className="h-11 px-3.5 inline-flex items-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
            >
              {t.signIn}
            </Link>
            <Link
              href="/login?mode=signup"
              className="hidden sm:inline-flex h-11 px-4 items-center rounded-full bg-[#A8532A] text-white text-[14px] font-semibold shadow-[0_1px_2px_rgba(168,83,42,0.25)] hover:bg-[#934621] transition-colors"
            >
              {t.getStarted}
            </Link>
          </div>
        </div>
      </header>
      </div>

      <main id="main-content" className="flex-1">
        {/* Hero: the promise, and one phone holding the real pass */}
        <LandingHero />

        {/* How it works */}
        <section
          id="how-it-works"
          className="bg-white border-y border-[#EAE4DC] py-16 md:py-24"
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
                  className="bg-[#FBF8F4] rounded-[20px] p-6 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.04)]"
                >
                  <span className="inline-block font-display text-[13px] font-bold text-[#8B411F] bg-[#A8532A]/10 px-2.5 py-1 rounded-lg mb-4 tabular-nums">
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

        {/* Live demo card */}
        <section id="live-demo" className="py-16 md:py-20">
          <div className="max-w-5xl mx-auto px-5 md:px-8">
            <div className="bg-white rounded-[24px] border border-[#EAE4DC] p-6 sm:p-8 md:p-10 shadow-[0_1px_2px_rgba(28,25,23,0.04)] grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-7 space-y-4">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F4EFE8] border border-[#EAE4DC] text-[12px] font-semibold text-[#8B411F]">
                  {t.demoBadge}
                </span>
                <h2 className="font-display text-[26px] md:text-[34px] font-bold tracking-[-0.02em] text-[#1C1917] leading-[1.15]">
                  {t.demoTitle}
                </h2>
                <p className="text-[15px] md:text-[16px] text-[#57534E] leading-[1.65] max-w-[46ch]">
                  {t.demoSubtitle}
                </p>
                <ul className="space-y-2 pt-1">
                  {t.demoNotes.map((note) => (
                    <li
                      key={note}
                      className="flex items-center gap-2 text-[13.5px] text-[#57534E]"
                    >
                      <span className="w-4 h-4 rounded-full bg-[#1F7A4D]/10 text-[#1F7A4D] inline-flex items-center justify-center shrink-0">
                        <svg
                          width="9"
                          height="9"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
                      {note}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href={DEMO_CARD_PATH}
                    className="inline-flex items-center justify-center min-h-[46px] px-6 rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold transition-colors"
                  >
                    {t.demoOpen}
                  </Link>
                  <Link
                    href={DEMO_JOIN_PATH}
                    className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] hover:bg-[#F4EFE8] text-[#1C1917] text-[14px] font-semibold transition-colors"
                  >
                    {t.demoJoin}
                  </Link>
                </div>
              </div>

              <div className="md:col-span-5 flex flex-col items-center">
                <div className="bg-[#FBF8F4] border border-[#EAE4DC] rounded-[20px] p-5 flex flex-col items-center gap-3">
                  <div
                    role="img"
                    aria-label={t.demoQrAlt}
                    className="w-[172px] h-[172px] rounded-[14px] bg-white p-2.5 border border-[#EAE4DC] [&>svg]:w-full [&>svg]:h-full"
                    dangerouslySetInnerHTML={{ __html: demoQrSvg }}
                  />
                  <span className="text-[12.5px] font-medium text-[#57534E]">
                    {t.demoQrCaption}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="bg-white border-y border-[#EAE4DC] py-16 md:py-24">
          <div className="max-w-5xl mx-auto px-5 md:px-8">
            <div className="max-w-2xl mb-10 md:mb-12">
              <h2 className="font-display text-[28px] md:text-[38px] font-bold tracking-[-0.02em] text-[#1C1917] mb-3">
                {t.pricingTitle}
              </h2>
              <p className="text-[16px] md:text-[18px] text-[#57534E]">{t.pricingSubtitle}</p>
            </div>

            <PricingBillingSelector lang={lang} />
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-16 md:py-24">
          <div className="max-w-3xl mx-auto px-5 md:px-8">
            <div className="mb-10 text-start">
              <h2 className="font-display text-[28px] md:text-[36px] font-bold tracking-[-0.02em] text-[#1C1917] mb-2.5">
                {t.faqTitle}
              </h2>
              <p className="text-[15px] md:text-[17px] text-[#57534E]">
                {t.faqSubtitle}
              </p>
            </div>

            <div className="bg-white rounded-[20px] border border-[#EAE4DC] divide-y divide-[#EAE4DC] overflow-hidden">
              {t.faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                const panelId = `faq-panel-${idx}`;
                const btnId = `faq-btn-${idx}`;
                return (
                  <div key={item.q}>
                    <button
                      id={btnId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full min-h-[56px] px-5 py-4 flex items-center justify-between gap-4 text-start text-[15px] font-semibold text-[#1C1917] hover:bg-[#FBF8F4]/70 transition-colors cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <span
                        aria-hidden="true"
                        className={`w-7 h-7 rounded-full border border-[#EAE4DC] bg-[#FBF8F4] text-[#57534E] inline-flex items-center justify-center shrink-0 transition-transform ${
                          isOpen ? "rotate-45 text-[#A8532A] border-[#A8532A]/40" : ""
                        }`}
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        >
                          <line x1="12" y1="5" x2="12" y2="19" />
                          <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                      </span>
                    </button>
                    {isOpen && (
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={btnId}
                        className="px-5 pb-5 text-[14.5px] leading-[1.7] text-[#57534E]"
                      >
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Two ways to go live */}
        <section id="close-cta" className="bg-[#1C1917] text-white py-16 md:py-24">
          <div className="max-w-5xl mx-auto px-5 md:px-8 space-y-8">
            <div className="max-w-xl">
              <h2 className="font-display text-[28px] md:text-[38px] font-bold tracking-[-0.02em] leading-[1.12]">
                {t.closeTitle}
              </h2>
              <p className="mt-3 text-[16px] md:text-[18px] text-white/75 leading-[1.6]">
                {t.closeSub}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-[22px] border border-white/15 bg-white/5 p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-2">
                  <span className="inline-block text-[12px] font-semibold tracking-wide text-[#F4C4A8]">
                    {lang === "ar" ? "الطريقة الأولى" : "OPTION 01"}
                  </span>
                  <h3 className="font-display text-[21px] font-bold text-white">
                    {t.diyTitle}
                  </h3>
                  <p className="text-[14.5px] text-white/75 leading-[1.65]">
                    {t.diyDesc}
                  </p>
                </div>
                <div>
                  <Link
                    href="/login?mode=signup"
                    className="inline-flex items-center justify-center min-h-[48px] px-7 rounded-[14px] bg-[#A8532A] text-white text-[15px] font-semibold hover:bg-[#934621] transition-colors w-full sm:w-auto"
                  >
                    {t.diyCta}
                  </Link>
                </div>
              </div>

              <div className="rounded-[22px] border border-white/15 bg-white/5 p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-2">
                  <span className="inline-block text-[12px] font-semibold tracking-wide text-[#F4C4A8]">
                    {lang === "ar" ? "الطريقة التانية" : "OPTION 02"}
                  </span>
                  <h3 className="font-display text-[21px] font-bold text-white">
                    {t.assistedTitle}
                  </h3>
                  <p className="text-[14.5px] text-white/75 leading-[1.65]">
                    {t.assistedDesc}
                  </p>
                </div>
                <div>
                  {SUPPORT_WA_DIGITS ? (
                    <a
                      href={assistedHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center min-h-[48px] px-7 rounded-[14px] border border-white/30 bg-white/10 hover:bg-white/15 text-white text-[15px] font-semibold transition-colors w-full sm:w-auto"
                    >
                      {t.assistedCtaWa}
                    </a>
                  ) : (
                    <Link
                      href={assistedHref}
                      className="inline-flex items-center justify-center min-h-[48px] px-7 rounded-[14px] border border-white/30 bg-white/10 hover:bg-white/15 text-white text-[15px] font-semibold transition-colors w-full sm:w-auto"
                    >
                      {t.assistedCta}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* On a phone the call to action stays reachable once the hero scrolls away.
          Mounting only when visible guarantees zero hidden focusable links. */}
      {ctaOffscreen && (
        <div
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#EAE4DC] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center gap-2.5"
        >
          <a
            href="#how-it-works"
            className="inline-flex flex-1 items-center justify-center h-11 rounded-[12px] bg-white border border-[#EAE4DC] text-[#1C1917] text-[15px] font-medium"
          >
            {t.ctaSecondary}
          </a>
          <Link
            href="/login?mode=signup"
            className="inline-flex flex-[1.2] items-center justify-center h-11 rounded-[12px] bg-[#A8532A] text-white text-[15px] font-semibold shadow-[0_4px_14px_rgba(168,83,42,0.24)]"
          >
            {t.ctaPrimary}
          </Link>
        </div>
      )}

      <footer className="bg-white border-t border-[#EAE4DC] px-5 md:px-8 pt-12 md:pt-16 pb-28 md:pb-10">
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
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#57534E] mb-2">
                {t.footerProduct}
              </p>
              <ul className="text-[13.5px]">
                <li><a href="#how-it-works" className="inline-flex items-center min-h-[44px] text-[#57534E] hover:text-[#1C1917] transition-colors">{t.footerHow}</a></li>
                <li><a href="#live-demo" className="inline-flex items-center min-h-[44px] text-[#57534E] hover:text-[#1C1917] transition-colors">{t.footerDemo}</a></li>
                <li><Link href="/pricing" className="inline-flex items-center min-h-[44px] text-[#57534E] hover:text-[#1C1917] transition-colors">{t.footerPricing}</Link></li>
                <li><a href="#faq" className="inline-flex items-center min-h-[44px] text-[#57534E] hover:text-[#1C1917] transition-colors">{t.footerFaq}</a></li>
                <li><Link href="/compare" className="inline-flex items-center min-h-[44px] text-[#57534E] hover:text-[#1C1917] transition-colors">{t.footerCompare}</Link></li>
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#57534E] mb-2">
                {t.footerStart}
              </p>
              <ul className="text-[13.5px]">
                <li><Link href="/login?mode=signup" className="inline-flex items-center min-h-[44px] text-[#57534E] hover:text-[#1C1917] transition-colors">{t.ctaPrimary}</Link></li>
                <li><Link href="/login" className="inline-flex items-center min-h-[44px] text-[#57534E] hover:text-[#1C1917] transition-colors">{t.footerSignIn}</Link></li>
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#57534E] mb-2">
                {t.footerLegal}
              </p>
              <ul className="text-[13.5px]">
                <li><Link href="/privacy" className="inline-flex items-center min-h-[44px] text-[#57534E] hover:text-[#1C1917] transition-colors">{t.footerPrivacy}</Link></li>
                <li><Link href="/terms" className="inline-flex items-center min-h-[44px] text-[#57534E] hover:text-[#1C1917] transition-colors">{t.footerTerms}</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#EAE4DC] flex items-center justify-between gap-4">
            <span className="text-[13px] text-[#57534E]">© {new Date().getFullYear()} {t.brand}</span>
            <LanguageToggle />
          </div>
        </div>
      </footer>
    </div>
  );
}
