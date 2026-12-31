"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { SealMark } from "@/components/SealMark";
import { LandingHero } from "@/components/LandingHero";
import { BidiText } from "@/components/BidiText";
import { qrSvgFor } from "@/lib/qr-svg";

const DEMO_CARD_PATH = "/c/R_KIsgX9t-8QFsxC";
const DEMO_CARD_URL = "https://seal-eg.vercel.app/c/R_KIsgX9t-8QFsxC";
const DEMO_JOIN_PATH = "/j/seal-wallet-test";

const SUPPORT_WA_DIGITS = (
  process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "201005400594"
).replace(/\D/g, "");
const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@seal-eg.com";

const copy = {
  en: {
    brand: "Seal",
    navPricing: "Pricing",
    navFaq: "FAQ",
    signIn: "Sign in",
    getStarted: "Get started",
    ctaPrimary: "Start the free trial",
    ctaSecondary: "See how it works",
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
    pricingLine: "14-day free trial, then 399 EGP / month — every feature included.",
    pricingLink: "See pricing",
    faqTitle: "Frequently asked questions",
    faqSubtitle: "Quick answers to what shop owners ask first.",
    faqMore: "See all frequently asked questions",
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
        q: "What happens after the 14-day free trial ends?",
        a: "You get a 3-day grace period and zero customer data is ever deleted. Renew anytime via Paymob card, InstaPay, or Vodafone Cash — all features stay included.",
      },
    ],
    footer: "Seal — Built for cafés, bakeries & local shops.",
    closeTitle: "Two ways to go live",
    closeSub: "Free for 14 days, no card required. Pick the path that fits your team.",
    diyTitle: "Set it up yourself in 5 minutes",
    diyDesc:
      "Design your card, pick stamps or points, print your counter QR, and start welcoming members right away.",
    diyCta: "Start the free trial",
    assistedTitle: "We set it up with you",
    assistedDesc:
      "Send us your logo, menu rewards, and colors — we configure your card and wallet passes with you so you launch today.",
    assistedCta: "Request setup help",
    assistedWaText:
      "Hi Seal team, I'd like help setting up a digital loyalty card for my shop.",
    footerProduct: "Product",
    footerStart: "Get started",
    footerContact: "Contact",
    footerLegal: "Legal",
    footerHow: "How it works",
    footerDemo: "Live demo",
    footerPricing: "Pricing",
    footerFaq: "FAQ",
    footerCompare: "Compare vs Revio",
    footerSignIn: "Sign in",
    footerPrivacy: "Privacy",
    footerTerms: "Terms",
    footerWhatsapp: "WhatsApp",
    skipToContent: "Skip to main content",
  },
  ar: {
    brand: "سيل",
    navPricing: "الأسعار",
    navFaq: "الأسئلة",
    signIn: "دخول",
    getStarted: "ابدأ مجانًا",
    ctaPrimary: "ابدأ التجربة المجانية",
    ctaSecondary: "شوف بيشتغل إزاي",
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
    demoBadge: "تجربة حية · كافيه سيل التجريبي",
    demoTitle: "جرّب كارت حي على موبايلك دلوقتي",
    demoSubtitle:
      "امسح الكود بكاميرا الموبايل أو دوس تحت عشان تفتح كارت حقيقي وتضيفه على Apple Wallet أو Google Wallet.",
    demoOpen: "افتح الكارت التجريبي",
    demoJoin: "جرّب التسجيل كعميل",
    demoQrAlt: "كود QR لفتح الكارت التجريبي لكافيه سيل التجريبي",
    demoQrCaption: "امسح بكاميرا آيفون أو أندرويد",
    demoNotes: [
      "كارت حقيقي على Apple Wallet و Google Wallet",
      "بيتحدّث تلقائي مع كل ختم",
      "بيئة تجربة آمنة — كافيه سيل التجريبي",
    ],
    pricingLine:
      "تجربة ١٤ يوم مجانًا، وبعدها ٣٩٩ ج.م شهريًا — بكل المميزات بدون استثناء.",
    pricingLink: "شوف الأسعار",
    faqTitle: "الأسئلة الشائعة",
    faqSubtitle: "إجابات سريعة على أكتر أسئلة أصحاب الكافيهات والمحلات.",
    faqMore: "شوف كل الأسئلة الشائعة",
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
        q: "إيه اللي بيحصل بعد ما الـ ١٤ يوم المجانيين يخلصوا؟",
        a: "ليك فترة سماح ٣ أيام ومفيش أي بيانات عملاء بتتمسح أبداً. تقدر تجدد في أي وقت بالكارت (Paymob) أو InstaPay أو Vodafone Cash — وكل المزايا موجودة.",
      },
    ],
    footer: "سيل — للكافيهات والمخابز والمحلات.",
    closeTitle: "طريقتين عشان تبدأ لايف",
    closeSub: "١٤ يوم مجانًا، من غير كارت. اختار الطريقة الأريح ليك.",
    diyTitle: "ابدأ لوحدك في ٥ دقايق",
    diyDesc:
      "صمّم كارتك، اختار أختام أو نقاط، اطبع كود الكاشير، وابدأ استقبل عملاءك على طول.",
    diyCta: "ابدأ التجربة المجانية",
    assistedTitle: "نجهّزهولك وإحنا معاك",
    assistedDesc:
      "ابعتلنا اللوجو والمكافآت وألوان محلك — وهنجهّزلك الكارت ومحفظة Apple و Google معاك عشان تبدأ النهاردة.",
    assistedCta: "اطلب مساعدة في التجهيز",
    assistedWaText: "أهلاً فريق سيل، عايز مساعدة في تجهيز كارت ولاء رقمي لمحلي.",
    footerProduct: "الموقع",
    footerStart: "ابدأ",
    footerContact: "تواصل معنا",
    footerLegal: "قانوني",
    footerHow: "بيشتغل إزاي؟",
    footerDemo: "جرّب كارت حي",
    footerPricing: "الأسعار",
    footerFaq: "الأسئلة الشائعة",
    footerCompare: "مقارنة مع Revio",
    footerSignIn: "دخول",
    footerPrivacy: "الخصوصية",
    footerTerms: "الشروط",
    footerWhatsapp: "واتساب",
    skipToContent: "تخطّي للمحتوى الرئيسي",
  },
} as const;

function revealStyle(index: number): CSSProperties {
  return { ["--reveal-i" as string]: index } as CSSProperties;
}

export function HomeClient() {
  const { lang } = useLanguage();
  const t = copy[lang];
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const landingRef = useRef<HTMLDivElement | null>(null);

  const demoQrSvg = useMemo(
    () => qrSvgFor(DEMO_CARD_URL, { margin: 1 }),
    []
  );

  const assistedHref = `https://wa.me/${SUPPORT_WA_DIGITS}?text=${encodeURIComponent(
    t.assistedWaText
  )}`;

  const [ctaOffscreen, setCtaOffscreen] = useState(false);

  useEffect(() => {
    document.title =
      lang === "ar"
        ? "سيل — بطاقات ولاء رقمية لمحلك"
        : "Seal — Digital Loyalty Cards for Your Shop";
  }, [lang]);

  // Landing-page-only scroll reveal: IntersectionObserver + CSS transitions.
  // Never hides anything without JS; respects prefers-reduced-motion; anything
  // already in view on load appears immediately without animating.
  useEffect(() => {
    const root = landingRef.current;
    if (!root) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof IntersectionObserver === "undefined") {
      return;
    }

    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (targets.length === 0) return;

    const vh = window.innerHeight || 800;
    const toObserve: HTMLElement[] = [];
    for (const el of targets) {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.95 && rect.bottom > 0) {
        el.classList.add("is-revealed", "is-revealed-instant");
      } else {
        toObserve.push(el);
      }
    }

    // Only apply hidden state once initial-viewport elements are marked instant.
    root.classList.add("reveal-ready");

    if (toObserve.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.95) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15 }
    );

    for (const el of toObserve) {
      observer.observe(el);
    }

    // Safety net: if a user jumps past a section via an anchor link or fast
    // scrollbar drag, reveal anything at or above the current viewport too.
    let scrollRaf = 0;
    const revealPassed = () => {
      scrollRaf = 0;
      const limit = (window.innerHeight || 800) * 0.95;
      for (const el of toObserve) {
        if (el.classList.contains("is-revealed")) continue;
        if (el.getBoundingClientRect().top < limit) {
          el.classList.add("is-revealed");
          observer.unobserve(el);
        }
      }
    };
    const onScrollReveal = () => {
      if (scrollRaf) return;
      scrollRaf = window.requestAnimationFrame(revealPassed);
    };
    window.addEventListener("scroll", onScrollReveal, { passive: true });

    return () => {
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      window.removeEventListener("scroll", onScrollReveal);
      observer.disconnect();
    };
  }, []);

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
    <div
      ref={landingRef}
      className="landing-reveal-root min-h-dvh flex flex-col bg-[#FBF8F4] text-[#1C1917]"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:px-4 focus:py-3 focus:rounded-[12px] focus:bg-[#1C1917] focus:text-white focus:text-[14px] focus:font-semibold"
      >
        {t.skipToContent}
      </a>

      {/* Top Navigation */}
      <div className="sticky top-0 z-20 px-3 pt-3 md:px-5 md:pt-4">
        <header className="max-w-5xl mx-auto rounded-[16px] bg-white border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.05),0_8px_24px_rgba(28,25,23,0.07)]">
          <div className="px-4 md:px-6 h-16 flex items-center justify-between gap-2">
            <Link href="/" className="inline-flex items-center gap-2.5 min-h-[44px] group shrink-0">
              <SealMark className="w-9 h-9 rounded-[11px]" priority />
              <span className="font-display text-[20px] font-bold tracking-[-0.01em] text-[#1C1917]">
                {t.brand}
              </span>
            </Link>

            <nav aria-label={lang === "ar" ? "روابط سريعة" : "Main navigation"} className="flex items-center gap-1.5 sm:gap-2.5">
              <Link
                href="/pricing"
                className="hidden sm:inline-flex h-11 px-3 items-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
              >
                {t.navPricing}
              </Link>
              <Link
                href="/faq"
                className="hidden md:inline-flex h-11 px-3 items-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
              >
                {t.navFaq}
              </Link>
              <LanguageToggle />
              <Link
                href="/login"
                className="h-11 px-3 inline-flex items-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors whitespace-nowrap"
              >
                {t.signIn}
              </Link>
              <Link
                href="/login?mode=signup"
                className="hidden sm:inline-flex h-11 px-4 items-center rounded-full bg-[#A8532A] text-white text-[14px] font-semibold shadow-[0_1px_2px_rgba(168,83,42,0.25)] hover:bg-[#934621] transition-colors whitespace-nowrap"
              >
                {t.getStarted}
              </Link>
            </nav>
          </div>
        </header>
      </div>

      <main id="main-content" className="flex-1">
        {/* Hero: never animated with scroll-reveal */}
        <LandingHero />

        {/* How it works */}
        <section
          id="how-it-works"
          className="bg-white border-y border-[#EAE4DC] py-14 md:py-20"
        >
          <div className="max-w-5xl mx-auto px-5 md:px-8">
            <div data-reveal style={revealStyle(0)} className="max-w-2xl mb-10 md:mb-12">
              <h2 className="font-display text-[28px] md:text-[36px] font-bold tracking-[-0.02em] text-[#1C1917] mb-3">
                {t.howTitle}
              </h2>
              <p className="text-[16px] md:text-[17px] text-[#57534E]">{t.howSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {t.steps.map((step, idx) => (
                <div
                  key={step.num}
                  data-reveal
                  style={revealStyle(idx + 1)}
                  className="bg-[#FBF8F4] rounded-[20px] p-6 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.04)]"
                >
                  <span className="inline-block font-display text-[13px] font-bold text-[#A8532A] bg-[#A8532A]/10 px-2.5 py-1 rounded-lg mb-4 tabular-nums">
                    {step.num}
                  </span>
                  <h3 className="font-display text-[18px] font-semibold text-[#1C1917] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-[14.5px] text-[#57534E] leading-[1.65]">
                    <BidiText text={step.desc} lang={lang} />
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Live demo card */}
        <section id="live-demo" className="py-14 md:py-20">
          <div className="max-w-5xl mx-auto px-5 md:px-8">
            <div
              data-reveal
              style={revealStyle(0)}
              className="bg-white rounded-[24px] border border-[#EAE4DC] p-6 sm:p-8 md:p-10 shadow-[0_1px_2px_rgba(28,25,23,0.04)] grid grid-cols-1 md:grid-cols-12 gap-8 items-center"
            >
              <div className="md:col-span-7 space-y-4">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F4EFE8] border border-[#EAE4DC] text-[12px] font-semibold text-[#A8532A]">
                  {t.demoBadge}
                </span>
                <h2 className="font-display text-[26px] md:text-[34px] font-bold tracking-[-0.02em] text-[#1C1917] leading-[1.15]">
                  {t.demoTitle}
                </h2>
                <p className="text-[15px] md:text-[16px] text-[#57534E] leading-[1.65] max-w-[46ch]">
                  <BidiText text={t.demoSubtitle} lang={lang} />
                </p>
                <ul className="space-y-2 pt-1">
                  {t.demoNotes.map((note, idx) => (
                    <li
                      key={note}
                      data-reveal
                      style={revealStyle(idx + 1)}
                      className="flex items-center gap-2 text-[14px] text-[#57534E]"
                    >
                      <span className="w-4 h-4 rounded-full bg-[#A8532A]/10 text-[#A8532A] inline-flex items-center justify-center shrink-0">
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
                      <span>
                        <BidiText text={note} lang={lang} />
                      </span>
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
                <div
                  data-reveal
                  style={revealStyle(2)}
                  className="bg-[#FBF8F4] border border-[#EAE4DC] rounded-[20px] p-5 flex flex-col items-center gap-3"
                >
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

        {/* Compact single-line pricing strip */}
        <section
          id="pricing"
          className="bg-white border-y border-[#EAE4DC] py-10 md:py-12"
        >
          <div
            data-reveal
            style={revealStyle(0)}
            className="max-w-5xl mx-auto px-5 md:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <p className="text-[16px] md:text-[18px] font-semibold text-[#1C1917]">
              <BidiText text={t.pricingLine} lang={lang} />
            </p>
            <Link
              href="/pricing"
              className="inline-flex items-center justify-center shrink-0 min-h-[44px] px-5 rounded-full border border-[#A8532A]/40 bg-[#FDF7F2] hover:bg-[#A8532A] text-[#A8532A] hover:text-white text-[14px] font-semibold transition-colors whitespace-nowrap"
            >
              {lang === "ar" ? `${t.pricingLink} ←` : `${t.pricingLink} →`}
            </Link>
          </div>
        </section>

        {/* FAQ (4 questions + link to full /faq) */}
        <section id="faq" className="py-14 md:py-20">
          <div className="max-w-3xl mx-auto px-5 md:px-8">
            <div data-reveal style={revealStyle(0)} className="mb-8 text-start">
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
                  <div key={item.q} data-reveal style={revealStyle(idx + 1)}>
                    <button
                      id={btnId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full min-h-[56px] px-5 py-4 flex items-center justify-between gap-4 text-start text-[15px] font-semibold text-[#1C1917] hover:bg-[#FBF8F4]/70 transition-colors cursor-pointer"
                    >
                      <span>
                        <BidiText text={item.q} lang={lang} />
                      </span>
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
                        <BidiText text={item.a} lang={lang} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div data-reveal style={revealStyle(2)} className="mt-6 text-start">
              <Link
                href="/faq"
                className="inline-flex items-center gap-1.5 min-h-[44px] text-[14.5px] font-semibold text-[#A8532A] hover:underline underline-offset-4"
              >
                {lang === "ar" ? `${t.faqMore} ←` : `${t.faqMore} →`}
              </Link>
            </div>
          </div>
        </section>

        {/* Two ways to go live */}
        <section id="close-cta" className="bg-[#1C1917] text-white py-14 md:py-20">
          <div className="max-w-5xl mx-auto px-5 md:px-8 space-y-8">
            <div data-reveal style={revealStyle(0)} className="max-w-xl">
              <h2 className="font-display text-[28px] md:text-[36px] font-bold tracking-[-0.02em] leading-[1.15]">
                {t.closeTitle}
              </h2>
              <p className="mt-3 text-[16px] md:text-[17px] text-white/75 leading-[1.6]">
                {t.closeSub}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div
                data-reveal
                style={revealStyle(1)}
                className="rounded-[22px] border border-white/15 bg-white/5 p-6 sm:p-7 flex flex-col justify-between gap-6"
              >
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

              <div
                data-reveal
                style={revealStyle(2)}
                className="rounded-[22px] border border-white/15 bg-white/5 p-6 sm:p-7 flex flex-col justify-between gap-6"
              >
                <div className="space-y-2">
                  <span className="inline-block text-[12px] font-semibold tracking-wide text-[#F4C4A8]">
                    {lang === "ar" ? "الطريقة التانية" : "OPTION 02"}
                  </span>
                  <h3 className="font-display text-[21px] font-bold text-white">
                    {t.assistedTitle}
                  </h3>
                  <p className="text-[14.5px] text-white/75 leading-[1.65]">
                    <BidiText text={t.assistedDesc} lang={lang} />
                  </p>
                </div>
                <div>
                  <a
                    href={assistedHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center min-h-[48px] px-7 rounded-[14px] border border-white/30 bg-white/10 hover:bg-white/15 text-white text-[15px] font-semibold transition-colors w-full sm:w-auto"
                  >
                    {t.assistedCta}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Sticky mobile bottom CTA (appears only once hero CTAs scroll away) */}
      {ctaOffscreen && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#EAE4DC] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center gap-2.5">
          <a
            href="#how-it-works"
            className="inline-flex flex-1 items-center justify-center h-11 rounded-[12px] bg-white border border-[#EAE4DC] text-[#1C1917] text-[14px] font-medium"
          >
            {t.ctaSecondary}
          </a>
          <Link
            href="/login?mode=signup"
            className="inline-flex flex-[1.2] items-center justify-center h-11 rounded-[12px] bg-[#A8532A] text-white text-[14px] font-semibold shadow-[0_4px_14px_rgba(168,83,42,0.24)]"
          >
            {t.ctaPrimary}
          </Link>
        </div>
      )}

      <footer className="bg-white border-t border-[#EAE4DC] px-5 md:px-8 pt-12 md:pt-14 pb-28 md:pb-10">
        <div className="max-w-5xl mx-auto">
          <div
            data-reveal
            style={revealStyle(0)}
            className="grid grid-cols-2 md:grid-cols-5 gap-8 md:gap-8"
          >
            <div className="col-span-2 md:col-span-1">
              <Link href="/" className="inline-flex items-center gap-2.5">
                <SealMark className="w-8 h-8 rounded-[10px]" priority />
                <span className="font-display text-[18px] font-bold text-[#1C1917]">
                  {t.brand}
                </span>
              </Link>
              <p className="mt-3 text-[13.5px] text-[#57534E] leading-[1.6] max-w-[22ch]">
                {t.footer}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#57534E] mb-2">
                {t.footerProduct}
              </p>
              <ul className="text-[13.5px]">
                <li>
                  <a href="#how-it-works" className="inline-flex items-center min-h-[40px] text-[#57534E] hover:text-[#1C1917] transition-colors">
                    {t.footerHow}
                  </a>
                </li>
                <li>
                  <a href="#live-demo" className="inline-flex items-center min-h-[40px] text-[#57534E] hover:text-[#1C1917] transition-colors">
                    {t.footerDemo}
                  </a>
                </li>
                <li>
                  <Link href="/pricing" className="inline-flex items-center min-h-[40px] text-[#57534E] hover:text-[#1C1917] transition-colors">
                    {t.footerPricing}
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className="inline-flex items-center min-h-[40px] text-[#57534E] hover:text-[#1C1917] transition-colors">
                    {t.footerFaq}
                  </Link>
                </li>
                <li>
                  <Link href="/compare" className="inline-flex items-center min-h-[40px] text-[#57534E] hover:text-[#1C1917] transition-colors">
                    <BidiText text={t.footerCompare} lang={lang} />
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#57534E] mb-2">
                {t.footerStart}
              </p>
              <ul className="text-[13.5px]">
                <li>
                  <Link href="/login?mode=signup" className="inline-flex items-center min-h-[40px] text-[#57534E] hover:text-[#1C1917] transition-colors">
                    {t.ctaPrimary}
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="inline-flex items-center min-h-[40px] text-[#57534E] hover:text-[#1C1917] transition-colors">
                    {t.footerSignIn}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#57534E] mb-2">
                {t.footerContact}
              </p>
              <ul className="text-[13.5px]">
                <li>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="inline-flex items-center min-h-[40px] text-[#57534E] hover:text-[#1C1917] transition-colors break-all"
                  >
                    <bdi dir="ltr">{SUPPORT_EMAIL}</bdi>
                  </a>
                </li>
                <li>
                  <a
                    href={assistedHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center min-h-[40px] text-[#57534E] hover:text-[#1C1917] transition-colors"
                  >
                    {t.footerWhatsapp}
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#57534E] mb-2">
                {t.footerLegal}
              </p>
              <ul className="text-[13.5px]">
                <li>
                  <Link href="/privacy" className="inline-flex items-center min-h-[40px] text-[#57534E] hover:text-[#1C1917] transition-colors">
                    {t.footerPrivacy}
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="inline-flex items-center min-h-[40px] text-[#57534E] hover:text-[#1C1917] transition-colors">
                    {t.footerTerms}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#EAE4DC] flex items-center justify-between gap-4">
            <span className="text-[13px] text-[#57534E]">
              © {new Date().getFullYear()} {t.brand}
            </span>
            <LanguageToggle />
          </div>
        </div>
      </footer>
    </div>
  );
}
