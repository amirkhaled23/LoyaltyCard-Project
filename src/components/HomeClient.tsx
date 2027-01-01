"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { ThemeToggle } from "@/lib/theme";
import { SealMark } from "@/components/SealMark";
import { LandingHero } from "@/components/LandingHero";
import { WalletPassPreview } from "@/components/WalletPassPreview";
import { BidiText } from "@/components/BidiText";
import { qrSvgFor } from "@/lib/qr-svg";
import { walletDesign } from "@/lib/wallet-card";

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
    navFeatures: "Features",
    navHow: "How it works",
    navPricing: "Pricing",
    navFaq: "FAQ",
    signIn: "Sign in",
    getStarted: "Get started",
    ctaPrimary: "Start the free trial",
    ctaSecondary: "See how it works",
    stats: [
      { value: "90%", label: "Wallet push open rate" },
      { value: "< 10s", label: "Customer sign-up at counter" },
      { value: "0 EGP", label: "Hardware or POS cost" },
      { value: "Offline", label: "Cashier works if Wi-Fi drops" },
    ],
    featuresEyebrow: "Features",
    featuresTitle: "What you get",
    featuresSub:
      "All you need to run a digital loyalty card. Set up takes minutes, not weeks.",
    bentoWalletTitle: "Apple & Google Wallet",
    bentoWalletDesc:
      "Cards live inside their wallet — plus nearby alerts for up to 10 branches.",
    bentoAddApple: "Add to Apple Wallet",
    bentoAddGoogle: "Add to Google Wallet",
    bentoNumbersTitle: "Clear numbers in EGP",
    bentoNumbersDesc:
      "See returning visits and repeat sales in EGP at a glance.",
    bentoPushBadgeTitle: "Reward ready 🎁",
    bentoPushBadgeSub: "Tap to claim it",
    bentoPushTitle: "Push messages",
    bentoPushDesc: "Send deals straight to their lock screen.",
    bentoQrPill: "Offline ready",
    bentoQrTitle: "Offline QR scanning",
    bentoQrDesc: "Scan from any phone — even if Wi-Fi drops.",
    bentoDesignTitle: "Your own card design",
    bentoDesignDesc: "Your colors, logo, cover photo, and VIP tiers.",
    bentoShieldGood: "4–5 ★ → Google Maps",
    bentoShieldBad: "1–3 ★ → Private inbox",
    bentoShieldTitle: "Smart Review Shield",
    bentoShieldDesc:
      "Send happy guests to Google Maps, catch issues privately.",
    anatomyTitle: "What is on the card",
    anatomySub:
      "One card lives in your customer's phone. Here is what each part does.",
    frontLabel: "Front",
    backLabel: "Back",
    frontCallouts: [
      { n: "1", text: "Your logo & shop name." },
      { n: "2", text: "Live stamp count — updates the second staff scan." },
      { n: "3", text: "Your own cover photo." },
      { n: "4", text: "Member name & reward goal." },
      { n: "5", text: "Scannable QR code — one scan to stamp." },
    ],
    backCallouts: [
      { n: "1", text: "Your latest message. Also shows on the lock screen." },
      { n: "2", text: "A referral link to bring friends from WhatsApp." },
      { n: "3", text: "A direct Google Maps review link." },
      { n: "4", text: "Your branches, WhatsApp & opening hours." },
      { n: "5", text: "Direct link to the customer's digital card." },
    ],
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
    demoInstant: "Or generate a demo for your own shop in 30s",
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
    shopPlaceholder: "Your shop name (optional)",
    assistedCta: "Request setup help",
    assistedWaText: (shop: string) =>
      shop.trim()
        ? `Hi Seal team, I'd like help setting up a digital loyalty card for my shop (${shop.trim()}).`
        : "Hi Seal team, I'd like help setting up a digital loyalty card for my shop.",
    footerProduct: "Product",
    footerStart: "Get started",
    footerContact: "Contact",
    footerLegal: "Legal",
    footerHow: "How it works",
    footerDemo: "Live demo",
    footerInstantDemo: "30s instant demo",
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
    navFeatures: "المميزات",
    navHow: "بيشتغل إزاي",
    navPricing: "الأسعار",
    navFaq: "الأسئلة",
    signIn: "دخول",
    getStarted: "ابدأ مجانًا",
    ctaPrimary: "ابدأ التجربة المجانية",
    ctaSecondary: "شوف بيشتغل إزاي",
    stats: [
      { value: "90%", label: "نسبة فتح إشعارات المحفظة" },
      { value: "< ١٠ ثواني", label: "تسجيل العميل عند الكاشير" },
      { value: "٠ ج.م", label: "أجهزة إضافية أو ربط POS" },
      { value: "أوفلاين", label: "شاشة الكاشير شغالة بدون نت" },
    ],
    featuresEyebrow: "المميزات",
    featuresTitle: "إيه اللي بتاخده مع سيل؟",
    featuresSub:
      "كل اللي محلك محتاجه في كارت واحد بسيط — تجهيزه بياخد دقايق مش أسابيع.",
    bentoWalletTitle: "Apple & Google Wallet",
    bentoWalletDesc:
      "الكارت جوّه محفظة العميل — مع إشعارات قرب لحد 10 فروع.",
    bentoAddApple: "Add to Apple Wallet",
    bentoAddGoogle: "Add to Google Wallet",
    bentoNumbersTitle: "أرقام واضحة بالجنيه",
    bentoNumbersDesc:
      "شوف الزيارات الراجعة ومبيعاتها بالجنيه في ثانية.",
    bentoPushBadgeTitle: "مكافأتك جاهزة 🎁",
    bentoPushBadgeSub: "ورّي الكاشير الكارت",
    bentoPushTitle: "رسائل شاشة القفل",
    bentoPushDesc: "ابعت عروضك مباشرة على شاشة القفل.",
    bentoQrPill: "شغال أوفلاين",
    bentoQrTitle: "سكانر شغال أوفلاين",
    bentoQrDesc: "اختم من أي موبايل حتى لو النت قطع.",
    bentoDesignTitle: "تصميم بهوية محلك",
    bentoDesignDesc: "ألوانك واللوجو وصورة المحل ومستويات VIP.",
    bentoShieldGood: "4–5 ★ ← Google Maps",
    bentoShieldBad: "1–3 ★ ← شكوى خاصة",
    bentoShieldTitle: "فلتر التقييمات الذكي",
    bentoShieldDesc:
      "عملاء 4–5 نجوم على Google Maps والشكاوى ليك في سرية.",
    anatomyTitle: "إيه اللي على الكارت؟",
    anatomySub:
      "كارت واحد جوّه موبايل عميلك — وده دور كل جزء فيه.",
    frontLabel: "وش الكارت",
    backLabel: "ظهر الكارت",
    frontCallouts: [
      { n: "1", text: "اللوجو واسم محلك." },
      { n: "2", text: "عدد الأختام — بيتحدّث لحظة المسح." },
      { n: "3", text: "صورة الغلاف الخاصة بيك." },
      { n: "4", text: "اسم العميل والمكافأة الجاية." },
      { n: "5", text: "كود QR سريع للختم في ثانية." },
    ],
    backCallouts: [
      { n: "1", text: "آخر رسالة ليك — بتظهر على شاشة القفل كمان." },
      { n: "2", text: "رابط دعوة صديق على WhatsApp." },
      { n: "3", text: "رابط تقييم مباشر على Google Maps." },
      { n: "4", text: "الفروع، WhatsApp، ومواعيد العمل." },
      { n: "5", text: "رابط مباشر للكارت الرقمي للعميل." },
    ],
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
    demoInstant: "أو جهّز ديمو باسم محلك في ٣٠ ثانية",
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
    shopPlaceholder: "اسم محلك (اختياري)",
    assistedCta: "اطلب مساعدة في التجهيز",
    assistedWaText: (shop: string) =>
      shop.trim()
        ? `أهلاً فريق سيل، عايز مساعدة في تجهيز كارت ولاء رقمي لمحلي (${shop.trim()}).`
        : "أهلاً فريق سيل، عايز مساعدة في تجهيز كارت ولاء رقمي لمحلي.",
    footerProduct: "الموقع",
    footerStart: "ابدأ",
    footerContact: "تواصل معنا",
    footerLegal: "قانوني",
    footerHow: "بيشتغل إزاي؟",
    footerDemo: "جرّب كارت حي",
    footerInstantDemo: "جهّز ديمو في ٣٠ ثانية",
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

function StepIcon({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="3" />
        <path d="M3 10h18" />
        <path d="M7 15h4" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <path d="M14 14h3v3h-3zM18 18h3v3h-3zM21 14v1M14 21h1" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function HomeClient() {
  const { lang } = useLanguage();
  const t = copy[lang];
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [shopLeadName, setShopLeadName] = useState("");
  const landingRef = useRef<HTMLDivElement | null>(null);

  const demoQrSvg = useMemo(
    () => qrSvgFor(DEMO_CARD_URL, { margin: 1 }),
    []
  );
  const showcaseDesign = useMemo(() => walletDesign({ brand_color: "#534733" }), []);

  const assistedHref = `https://wa.me/${SUPPORT_WA_DIGITS}?text=${encodeURIComponent(
    t.assistedWaText(shopLeadName)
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

            <nav aria-label={lang === "ar" ? "روابط سريعة" : "Main navigation"} className="flex items-center gap-1 sm:gap-2">
              <a
                href="#features"
                className="hidden lg:inline-flex h-11 px-3 items-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors whitespace-nowrap"
              >
                {t.navFeatures}
              </a>
              <a
                href="#how-it-works"
                className="hidden lg:inline-flex h-11 px-3 items-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors whitespace-nowrap"
              >
                {t.navHow}
              </a>
              <Link
                href="/pricing"
                className="hidden sm:inline-flex h-11 px-3 items-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors whitespace-nowrap"
              >
                {t.navPricing}
              </Link>
              <Link
                href="/faq"
                className="hidden md:inline-flex h-11 px-3 items-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors whitespace-nowrap"
              >
                {t.navFaq}
              </Link>
              <ThemeToggle />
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
        {/* 1. Hero (never animated with scroll-reveal) */}
        <LandingHero />

        {/* 2. 4-Stat Benchmark Strip */}
        <section className="bg-white border-y border-[#EAE4DC] py-8 md:py-10">
          <div className="max-w-5xl mx-auto px-5 md:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {t.stats.map((stat, idx) => (
              <div
                key={stat.label}
                data-reveal
                style={revealStyle(idx)}
                className="text-center md:text-start space-y-1"
              >
                <p className="font-display text-[26px] md:text-[32px] font-bold tracking-[-0.02em] text-[#A8532A] tabular-nums leading-none">
                  {stat.value}
                </p>
                <p className="text-[13px] md:text-[13.5px] font-medium text-[#57534E]">
                  <BidiText text={stat.label} lang={lang} />
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Visual-First Features Bento Grid */}
        <section id="features" className="py-14 md:py-20">
          <div className="max-w-5xl mx-auto px-5 md:px-8">
            <div
              data-reveal
              style={revealStyle(0)}
              className="text-center max-w-xl mx-auto mb-10 md:mb-12"
            >
              <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#A8532A] mb-2">
                {t.featuresEyebrow}
              </p>
              <h2 className="font-display text-[30px] md:text-[40px] font-bold tracking-[-0.02em] text-[#1C1917] mb-2.5 leading-[1.12]">
                {t.featuresTitle}
              </h2>
              <p className="text-[15.5px] md:text-[17px] text-[#57534E]">
                <BidiText text={t.featuresSub} lang={lang} />
              </p>
            </div>

            {/* Top asymmetric row: Tall Wallet showcase + Right stacked column */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Tall Left Card: Real Apple & Google Wallet Pass Preview */}
              <article
                data-reveal
                style={revealStyle(1)}
                className="lg:col-span-6 bg-white rounded-[24px] border border-[#EAE4DC] p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-[0_1px_2px_rgba(28,25,23,0.03)]"
              >
                <div className="rounded-[18px] bg-[#F4EFE8] border border-[#EAE4DC] px-4 py-6 flex items-center justify-center">
                  <div className="preserve-light w-full max-w-[230px]">
                    <WalletPassPreview
                      shopName={lang === "ar" ? "روست آند كو" : "Roast & Co."}
                      logoUrl={null}
                      stripUrl="/roast-and-co-strip.jpg"
                      memberName={lang === "ar" ? "مريم" : "Mariam"}
                      rewardLabel={lang === "ar" ? "قهوة مجانية" : "Free coffee"}
                      count={6}
                      target={8}
                      mode="stamps"
                      bg={showcaseDesign.bg}
                      fg={showcaseDesign.fg}
                      labelColor={showcaseDesign.label}
                      qrSvg={demoQrSvg}
                      lang={lang}
                      code="4021 8837 1190"
                    />
                  </div>
                </div>
                <div className="space-y-3">
                  <div>
                    <h3 className="font-display text-[19px] font-bold text-[#1C1917]">
                      <bdi dir="ltr">{t.bentoWalletTitle}</bdi>
                    </h3>
                    <p className="text-[14px] text-[#57534E] mt-1 leading-[1.55]">
                      <BidiText text={t.bentoWalletDesc} lang={lang} />
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="preserve-light inline-flex items-center gap-2 px-3 py-1.5 rounded-[10px] bg-[#1C1917] text-white text-[11.5px] font-semibold ring-1 ring-white/20">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="6" width="18" height="13" rx="2.5" />
                        <path d="M3 10h18" />
                      </svg>
                      <bdi dir="ltr">{t.bentoAddApple}</bdi>
                    </span>
                    <span className="preserve-light inline-flex items-center gap-2 px-3 py-1.5 rounded-[10px] bg-[#1C1917] text-white text-[11.5px] font-semibold ring-1 ring-white/20">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="5" width="18" height="14" rx="2.5" />
                        <path d="M3 10h18M8 15h4" />
                      </svg>
                      <bdi dir="ltr">{t.bentoAddGoogle}</bdi>
                    </span>
                  </div>
                </div>
              </article>

              {/* Right Stacked Column */}
              <div className="lg:col-span-6 flex flex-col gap-4">
                {/* Wide Chart Card */}
                <article
                  data-reveal
                  style={revealStyle(2)}
                  className="bg-white rounded-[24px] border border-[#EAE4DC] p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-[0_1px_2px_rgba(28,25,23,0.03)]"
                >
                  <div className="w-full overflow-hidden rounded-[14px] bg-[#FBF8F4] border border-[#EAE4DC]/80 pt-3">
                    <svg
                      viewBox="0 0 360 92"
                      className="w-full h-[96px] block"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id="sealChartGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#A8532A" stopOpacity="0.24" />
                          <stop offset="100%" stopColor="#A8532A" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M0 78 C42 74, 72 52, 112 56 C152 60, 182 36, 226 38 C270 40, 304 16, 360 12 L360 92 L0 92 Z"
                        fill="url(#sealChartGrad)"
                      />
                      <path
                        d="M0 78 C42 74, 72 52, 112 56 C152 60, 182 36, 226 38 C270 40, 304 16, 360 12"
                        fill="none"
                        stroke="#A8532A"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-display text-[18px] font-bold text-[#1C1917]">
                      <BidiText text={t.bentoNumbersTitle} lang={lang} />
                    </h3>
                    <p className="text-[14px] text-[#57534E] mt-1">
                      <BidiText text={t.bentoNumbersDesc} lang={lang} />
                    </p>
                  </div>
                </article>

                {/* Split Mini Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
                  {/* Push messages */}
                  <article
                    data-reveal
                    style={revealStyle(3)}
                    className="bg-white rounded-[24px] border border-[#EAE4DC] p-5 flex flex-col justify-between gap-5 shadow-[0_1px_2px_rgba(28,25,23,0.03)]"
                  >
                    <div className="rounded-[14px] bg-[#F4EFE8] border border-[#EAE4DC] px-3 py-2.5 flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-[10px] bg-white border border-[#EAE4DC] text-[#A8532A] inline-flex items-center justify-center shrink-0">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                        </svg>
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12px] font-bold text-[#1C1917] leading-tight">
                          {t.bentoPushBadgeTitle}
                        </p>
                        <p className="text-[11px] text-[#57534E] leading-tight mt-0.5">
                          {t.bentoPushBadgeSub}
                        </p>
                      </div>
                    </div>
                    <div>
                      <h3 className="font-display text-[17px] font-bold text-[#1C1917]">
                        {t.bentoPushTitle}
                      </h3>
                      <p className="text-[13.5px] text-[#57534E] mt-1 leading-[1.5]">
                        {t.bentoPushDesc}
                      </p>
                    </div>
                  </article>

                  {/* Offline QR scanning */}
                  <article
                    data-reveal
                    style={revealStyle(4)}
                    className="bg-white rounded-[24px] border border-[#EAE4DC] p-5 flex flex-col justify-between gap-5 shadow-[0_1px_2px_rgba(28,25,23,0.03)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-11 h-11 rounded-[14px] bg-[#A8532A]/10 text-[#A8532A] inline-flex items-center justify-center shrink-0">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="3" y="3" width="7" height="7" rx="1" />
                          <rect x="14" y="3" width="7" height="7" rx="1" />
                          <rect x="3" y="14" width="7" height="7" rx="1" />
                          <path d="M14 14h3v3h-3zM20 14v3M14 20h7" />
                        </svg>
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#FDF7F2] border border-[#E7C9B4] text-[11px] font-semibold text-[#8B411F] whitespace-nowrap">
                        {t.bentoQrPill}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-[17px] font-bold text-[#1C1917]">
                        <BidiText text={t.bentoQrTitle} lang={lang} />
                      </h3>
                      <p className="text-[13.5px] text-[#57534E] mt-1 leading-[1.5]">
                        <BidiText text={t.bentoQrDesc} lang={lang} />
                      </p>
                    </div>
                  </article>
                </div>
              </div>
            </div>

            {/* Bottom 2-column row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              {/* Your own card design */}
              <article
                data-reveal
                style={revealStyle(5)}
                className="bg-white rounded-[24px] border border-[#EAE4DC] p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-[0_1px_2px_rgba(28,25,23,0.03)]"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  {["#534733", "#A8532A", "#703830", "#304A68", "#1F7A4D"].map(
                    (swatch) => (
                      <span
                        key={swatch}
                        className="w-10 h-10 rounded-full border border-black/10 shadow-sm shrink-0"
                        style={{ backgroundColor: swatch }}
                        aria-hidden="true"
                      />
                    )
                  )}
                  <span
                    aria-hidden="true"
                    className="w-10 h-10 rounded-full border-2 border-dashed border-[#D6CEC3] text-[#57534E] inline-flex items-center justify-center text-[18px] font-medium shrink-0"
                  >
                    +
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-[18px] font-bold text-[#1C1917]">
                    {t.bentoDesignTitle}
                  </h3>
                  <p className="text-[14px] text-[#57534E] mt-1">
                    <BidiText text={t.bentoDesignDesc} lang={lang} />
                  </p>
                </div>
              </article>

              {/* Smart Review Shield */}
              <article
                data-reveal
                style={revealStyle(6)}
                className="bg-white rounded-[24px] border border-[#EAE4DC] p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-[0_1px_2px_rgba(28,25,23,0.03)]"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3.5 py-2 rounded-[12px] bg-[#FDF7F2] border border-[#E7C9B4] text-[12.5px] font-semibold text-[#8B411F]">
                    <BidiText text={t.bentoShieldGood} lang={lang} />
                  </span>
                  <span className="px-3.5 py-2 rounded-[12px] bg-[#F4EFE8] border border-[#EAE4DC] text-[12.5px] font-semibold text-[#57534E]">
                    <BidiText text={t.bentoShieldBad} lang={lang} />
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-[18px] font-bold text-[#1C1917]">
                    <BidiText text={t.bentoShieldTitle} lang={lang} />
                  </h3>
                  <p className="text-[14px] text-[#57534E] mt-1">
                    <BidiText text={t.bentoShieldDesc} lang={lang} />
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 4. Card Anatomy (Floating Front & Back with Numbered Pins) */}
        <section
          id="card-anatomy"
          className="bg-white border-y border-[#EAE4DC] py-14 md:py-20"
        >
          <div className="max-w-5xl mx-auto px-5 md:px-8">
            <div
              data-reveal
              style={revealStyle(0)}
              className="text-center max-w-xl mx-auto mb-12"
            >
              <h2 className="font-display text-[30px] md:text-[38px] font-bold tracking-[-0.02em] text-[#1C1917] mb-2.5">
                {t.anatomyTitle}
              </h2>
              <p className="text-[15.5px] md:text-[17px] text-[#57534E]">
                {t.anatomySub}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-10 max-w-4xl mx-auto items-start">
              {/* Front column */}
              <div data-reveal style={revealStyle(1)} className="flex flex-col items-center">
                <p className="text-[13px] font-semibold text-[#57534E] mb-4">
                  {t.frontLabel}
                </p>
                <div className="relative mx-auto w-full max-w-[316px] px-5">
                  <div className="preserve-light rounded-[18px] shadow-[0_18px_40px_-20px_rgba(28,25,23,0.45)] overflow-hidden">
                    <WalletPassPreview
                      shopName={lang === "ar" ? "روست آند كو" : "Roast & Co."}
                      logoUrl={null}
                      stripUrl="/roast-and-co-strip.jpg"
                      memberName={lang === "ar" ? "مريم" : "Mariam"}
                      rewardLabel={lang === "ar" ? "قهوة مجانية" : "Free coffee"}
                      count={6}
                      target={8}
                      mode="stamps"
                      bg={showcaseDesign.bg}
                      fg={showcaseDesign.fg}
                      labelColor={showcaseDesign.label}
                      qrSvg={demoQrSvg}
                      lang={lang}
                      code="4021 8837 1190"
                    />
                  </div>
                  <span aria-hidden="true" className="absolute top-[5%] start-1 z-10 w-6 h-6 rounded-full bg-[#A8532A] text-white text-[11px] font-bold ring-2 ring-white shadow-md inline-flex items-center justify-center tabular-nums">1</span>
                  <span aria-hidden="true" className="absolute top-[5%] end-1 z-10 w-6 h-6 rounded-full bg-[#A8532A] text-white text-[11px] font-bold ring-2 ring-white shadow-md inline-flex items-center justify-center tabular-nums">2</span>
                  <span aria-hidden="true" className="absolute top-[30%] start-1 z-10 w-6 h-6 rounded-full bg-[#A8532A] text-white text-[11px] font-bold ring-2 ring-white shadow-md inline-flex items-center justify-center tabular-nums">3</span>
                  <span aria-hidden="true" className="absolute top-[57%] start-1 z-10 w-6 h-6 rounded-full bg-[#A8532A] text-white text-[11px] font-bold ring-2 ring-white shadow-md inline-flex items-center justify-center tabular-nums">4</span>
                  <span aria-hidden="true" className="absolute top-[79%] end-1 z-10 w-6 h-6 rounded-full bg-[#A8532A] text-white text-[11px] font-bold ring-2 ring-white shadow-md inline-flex items-center justify-center tabular-nums">5</span>
                </div>

                <ol className="w-full max-w-[316px] mx-auto mt-6 space-y-2.5 px-5">
                  {t.frontCallouts.map((c) => (
                    <li key={c.n} className="flex items-start gap-2.5 text-[13px] text-[#57534E] leading-[1.45]">
                      <span className="mt-0.5 w-5 h-5 rounded-full bg-[#A8532A]/12 text-[#A8532A] text-[10.5px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums">
                        {c.n}
                      </span>
                      <span>
                        <BidiText text={c.text} lang={lang} />
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Back column (authentic dark iOS Apple Wallet back-of-pass) */}
              <div data-reveal style={revealStyle(2)} className="flex flex-col items-center">
                <p className="text-[13px] font-semibold text-[#57534E] mb-4">
                  {t.backLabel}
                </p>
                <div className="relative mx-auto w-full max-w-[316px] px-5">
                  <div className="preserve-light rounded-[18px] bg-[#1C1C1E] text-white shadow-[0_18px_40px_-20px_rgba(28,25,23,0.45)] overflow-hidden flex flex-col divide-y divide-white/10">
                    <div className="px-4 py-3 flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-white truncate">
                        {lang === "ar" ? "روست آند كو" : "Roast & Co."}
                      </span>
                      <span className="text-[12.5px] font-semibold text-[#60A5FA] shrink-0">
                        {lang === "ar" ? "تم" : "Done"}
                      </span>
                    </div>
                    <div className="px-4 py-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-white/55">
                        {lang === "ar" ? "آخر رسالة" : "LATEST MESSAGE"}
                      </p>
                      <p className="text-[12.5px] text-white/95 mt-0.5 leading-snug">
                        {lang === "ar"
                          ? "نورتنا! فاضل ختمان على قهوتك المجانية."
                          : "Thanks for visiting! 2 more stamps for a free coffee."}
                      </p>
                    </div>
                    <div className="px-4 py-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-white/55">
                        {lang === "ar" ? "ادعو صديق" : "INVITE A FRIEND"}
                      </p>
                      <p className="text-[12px] text-[#60A5FA] mt-0.5 truncate" dir="ltr">
                        seal-eg.vercel.app/j/roast?ref=...
                      </p>
                    </div>
                    <div className="px-4 py-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-white/55">
                        {lang === "ar" ? "قيّمنا على جوجل" : "RATE US ON GOOGLE"}
                      </p>
                      <p className="text-[12px] text-[#60A5FA] mt-0.5 truncate" dir="ltr">
                        maps.google.com/review/...
                      </p>
                    </div>
                    <div className="px-4 py-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-white/55">
                        {lang === "ar" ? "واتساب والمواعيد" : "WHATSAPP & HOURS"}
                      </p>
                      <p className="text-[12px] text-white/85 mt-0.5">
                        {lang === "ar"
                          ? "المعادي، القاهرة · يوميًا ٨ ص – ١٢ ص"
                          : "Maadi, Cairo · Daily 8 AM – 12 AM"}
                      </p>
                    </div>
                    <div className="px-4 py-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-white/55">
                        {lang === "ar" ? "الكارت الرقمي" : "DIGITAL CARD"}
                      </p>
                      <p className="text-[12px] text-white/75 mt-0.5 truncate" dir="ltr">
                        seal-eg.vercel.app/c/...
                      </p>
                    </div>
                  </div>
                  <span aria-hidden="true" className="absolute top-[20%] end-1 z-10 w-6 h-6 rounded-full bg-[#A8532A] text-white text-[11px] font-bold ring-2 ring-white shadow-md inline-flex items-center justify-center tabular-nums">1</span>
                  <span aria-hidden="true" className="absolute top-[39%] end-1 z-10 w-6 h-6 rounded-full bg-[#A8532A] text-white text-[11px] font-bold ring-2 ring-white shadow-md inline-flex items-center justify-center tabular-nums">2</span>
                  <span aria-hidden="true" className="absolute top-[55%] end-1 z-10 w-6 h-6 rounded-full bg-[#A8532A] text-white text-[11px] font-bold ring-2 ring-white shadow-md inline-flex items-center justify-center tabular-nums">3</span>
                  <span aria-hidden="true" className="absolute top-[71%] end-1 z-10 w-6 h-6 rounded-full bg-[#A8532A] text-white text-[11px] font-bold ring-2 ring-white shadow-md inline-flex items-center justify-center tabular-nums">4</span>
                  <span aria-hidden="true" className="absolute top-[87%] end-1 z-10 w-6 h-6 rounded-full bg-[#A8532A] text-white text-[11px] font-bold ring-2 ring-white shadow-md inline-flex items-center justify-center tabular-nums">5</span>
                </div>

                <ol className="w-full max-w-[316px] mx-auto mt-6 space-y-2.5 px-5">
                  {t.backCallouts.map((c) => (
                    <li key={c.n} className="flex items-start gap-2.5 text-[13px] text-[#57534E] leading-[1.45]">
                      <span className="mt-0.5 w-5 h-5 rounded-full bg-[#A8532A]/12 text-[#A8532A] text-[10.5px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums">
                        {c.n}
                      </span>
                      <span>
                        <BidiText text={c.text} lang={lang} />
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* 5. How it works */}
        <section id="how-it-works" className="py-14 md:py-20">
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
                  className="bg-white rounded-[20px] p-6 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.04)]"
                >
                  <div className="flex items-center gap-2.5 mb-4">
                    <span className="w-10 h-10 rounded-[12px] bg-[#A8532A]/10 text-[#A8532A] inline-flex items-center justify-center shrink-0">
                      <StepIcon index={idx} />
                    </span>
                    <span className="font-display text-[13px] font-bold text-[#A8532A] tabular-nums">
                      {step.num}
                    </span>
                  </div>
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

        {/* 6. Live demo card */}
        <section
          id="live-demo"
          className="bg-white border-y border-[#EAE4DC] py-14 md:py-20"
        >
          <div className="max-w-5xl mx-auto px-5 md:px-8">
            <div
              data-reveal
              style={revealStyle(0)}
              className="bg-[#FBF8F4] rounded-[24px] border border-[#EAE4DC] p-6 sm:p-8 md:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center"
            >
              <div className="md:col-span-7 space-y-4">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-[#EAE4DC] text-[12px] font-semibold text-[#A8532A]">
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
                    className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-[14px] border border-[#EAE4DC] bg-white hover:bg-[#F4EFE8] text-[#1C1917] text-[14px] font-semibold transition-colors"
                  >
                    {t.demoJoin}
                  </Link>
                </div>
                <div>
                  <Link
                    href="/demo"
                    className="inline-flex items-center gap-1 min-h-[40px] text-[13.5px] font-semibold text-[#A8532A] hover:underline underline-offset-4"
                  >
                    {lang === "ar" ? `${t.demoInstant} ←` : `${t.demoInstant} →`}
                  </Link>
                </div>
              </div>

              <div className="md:col-span-5 flex flex-col items-center">
                <div
                  data-reveal
                  style={revealStyle(2)}
                  className="bg-white border border-[#EAE4DC] rounded-[20px] p-5 flex flex-col items-center gap-3 shadow-[0_1px_2px_rgba(28,25,23,0.04)]"
                >
                  <div
                    role="img"
                    aria-label={t.demoQrAlt}
                    className="preserve-light w-[172px] h-[172px] rounded-[14px] bg-white p-2 border border-[#EAE4DC] [&>svg]:w-full [&>svg]:h-full"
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

        {/* 7. Compact single-line pricing strip */}
        <section id="pricing" className="py-10 md:py-12">
          <div className="max-w-5xl mx-auto px-5 md:px-8">
            <div
              data-reveal
              style={revealStyle(0)}
              className="rounded-[20px] bg-white border border-[#EAE4DC] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <p className="text-[16px] md:text-[17.5px] font-semibold text-[#1C1917]">
                <BidiText text={t.pricingLine} lang={lang} />
              </p>
              <Link
                href="/pricing"
                className="inline-flex items-center justify-center shrink-0 min-h-[44px] px-5 rounded-full border border-[#A8532A]/40 bg-[#FDF7F2] hover:bg-[#A8532A] text-[#A8532A] hover:text-white text-[14px] font-semibold transition-colors whitespace-nowrap"
              >
                {lang === "ar" ? `${t.pricingLink} ←` : `${t.pricingLink} →`}
              </Link>
            </div>
          </div>
        </section>

        {/* 8. FAQ (4 questions + link to full /faq) */}
        <section id="faq" className="bg-white border-t border-[#EAE4DC] py-14 md:py-20">
          <div className="max-w-3xl mx-auto px-5 md:px-8">
            <div data-reveal style={revealStyle(0)} className="mb-8 text-start">
              <h2 className="font-display text-[28px] md:text-[36px] font-bold tracking-[-0.02em] text-[#1C1917] mb-2.5">
                {t.faqTitle}
              </h2>
              <p className="text-[15px] md:text-[17px] text-[#57534E]">
                {t.faqSubtitle}
              </p>
            </div>

            <div className="bg-[#FBF8F4] rounded-[20px] border border-[#EAE4DC] divide-y divide-[#EAE4DC] overflow-hidden">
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
                      className="w-full min-h-[56px] px-5 py-4 flex items-center justify-between gap-4 text-start text-[15px] font-semibold text-[#1C1917] hover:bg-white/70 transition-colors cursor-pointer"
                    >
                      <span>
                        <BidiText text={item.q} lang={lang} />
                      </span>
                      <span
                        aria-hidden="true"
                        className={`w-7 h-7 rounded-full border border-[#EAE4DC] bg-white text-[#57534E] inline-flex items-center justify-center shrink-0 transition-transform ${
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

        {/* 9. Two ways to go live */}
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
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <input
                    type="text"
                    value={shopLeadName}
                    onChange={(e) => setShopLeadName(e.target.value)}
                    placeholder={t.shopPlaceholder}
                    aria-label={t.shopPlaceholder}
                    className="flex-1 min-w-0 h-[48px] px-4 rounded-[14px] bg-white/10 border border-white/20 text-[14px] text-white placeholder:text-white/50 focus:outline-none focus:border-[#F4C4A8]"
                  />
                  <a
                    href={assistedHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-[14px] border border-white/30 bg-white/10 hover:bg-white/15 text-white text-[14.5px] font-semibold transition-colors whitespace-nowrap"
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
                  <Link href="/demo" className="inline-flex items-center min-h-[40px] text-[#57534E] hover:text-[#1C1917] transition-colors">
                    {t.footerInstantDemo}
                  </Link>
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

          <div className="mt-10 pt-6 border-t border-[#EAE4DC] flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-[12.5px] text-[#57534E]">
              © {new Date().getFullYear()} {t.brand}
            </p>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <LanguageToggle />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
