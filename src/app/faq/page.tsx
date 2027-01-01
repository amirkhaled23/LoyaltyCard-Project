"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { ThemeToggle } from "@/lib/theme";
import { SealMark } from "@/components/SealMark";
import { BidiText } from "@/components/BidiText";

const SUPPORT_WA_DIGITS = (
  process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "201005400594"
).replace(/\D/g, "");
const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@seal-eg.com";

const copy = {
  en: {
    brand: "Seal",
    navPricing: "Pricing",
    navSignIn: "Sign in",
    navGetStarted: "Get started",
    badge: "Frequently asked questions",
    title: "Everything shop owners ask before launching",
    subtitle:
      "Clear answers on setup, Apple Wallet & Google Wallet, offline mode, pricing, and customer messages.",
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
        a: "Yes. Send broadcasts to all members, lapsed visitors (21+ days away), or customers close to a reward — plus automated comeback nudges, birthday rewards, and nearby location alerts.",
      },
      {
        q: "Can I manage multiple branches and prevent staff fraud?",
        a: "Yes. Add up to 10 branches on the same pass with branch-level analytics, plus daily stamp caps and cooldown timers so cashiers cannot stamp the same customer repeatedly.",
      },
      {
        q: "How do Android customers who don't use Google Wallet keep their card?",
        a: "Every member also gets a fast web card link they can save on their home screen or straight in WhatsApp in one tap, and staff can always look them up by phone number.",
      },
    ],
    ctaTitle: "Still have a question?",
    ctaSub: "Message us on WhatsApp or start your 14-day free trial — no card required.",
    ctaPrimary: "Start the free trial",
    ctaWa: "WhatsApp us",
    waText: "Hi Seal team, I have a question about digital loyalty cards for my shop.",
    backHome: "Back to home",
    footerContact: "Contact",
  },
  ar: {
    brand: "سيل",
    navPricing: "الأسعار",
    navSignIn: "دخول",
    navGetStarted: "ابدأ مجانًا",
    badge: "الأسئلة الشائعة",
    title: "كل اللي بيسأله صاحب المحل قبل ما يبدأ",
    subtitle:
      "إجابات واضحة عن التجهيز، ومزايا Apple Wallet و Google Wallet، والعمل أوفلاين، والأسعار، والرسائل.",
    faqs: [
      {
        q: "هل أحتاج أجهزة مخصوصة أو ربط مع السيستم (POS)؟",
        a: "لأ خالص. سيل بيشتغل من المتصفح على أي موبايل أو تابلت أو لابتوب عندك على الكاشير، وتقدر تبدأ لايف في ٥ دقايق.",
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
        a: "أيوه. اختار أختام أو نقاط، وضيف سلم مكافآت متعدد المراحل. هدايا نص السلم بتتسلّم مرة واحدة في الدورة من غير ما الكارت يصفر.",
      },
      {
        q: "إيه اللي بيحصل بعد ما الـ ١٤ يوم المجانيين يخلصوا؟",
        a: "ليك فترة سماح ٣ أيام ومفيش أي بيانات عملاء بتتمسح أبداً. تقدر تجدد في أي وقت بالكارت (Paymob) أو InstaPay أو Vodafone Cash — وكل المميزات موجودة.",
      },
      {
        q: "هل أقدر أبعت رسائل على شاشة قفل العملاء؟",
        a: "أيوه. ابعت رسالة لكل العملاء، أو اللي غايبين ٢١ يوم أو أكتر، أو القريبين من المكافأة — مع رسائل رجوع تلقائية، وهدايا عيد الميلاد، وإشعارات القرب من المحل.",
      },
      {
        q: "هل ينفع أضيف أكتر من فرع وأحمي المحل من تلاعب الكاشير؟",
        a: "أيوه. تقدر تضيف لحد ١٠ فروع على نفس الكارت مع تحليلات لكل فرع، وتفعّل حد أقصى للأختام يوميًا ووقت انتظار بين كل ختم والتاني.",
      },
      {
        q: "لو عميل أندرويد مش بيستخدم Google Wallet بيحتفظ بكارته إزاي؟",
        a: "كل عميل بياخد رابط كارت ويب سريع يقدر يضيفه على الشاشة الرئيسية أو يحفظه على WhatsApp بضغطة واحدة، والموظف دايمًا يقدر يلاقيه برقم موبايله.",
      },
    ],
    ctaTitle: "لسه عندك سؤال؟",
    ctaSub: "كلّمنا على واتساب أو ابدأ تجربتك المجانية ١٤ يوم — من غير كارت.",
    ctaPrimary: "ابدأ التجربة المجانية",
    ctaWa: "كلّمنا على واتساب",
    waText: "أهلاً فريق سيل، عندي سؤال بخصوص كارت الولاء الرقمي لمحلي.",
    backHome: "الرجوع للرئيسية",
    footerContact: "تواصل معنا",
  },
} as const;

export default function FaqPage() {
  const { lang } = useLanguage();
  const t = copy[lang];
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const waHref = `https://wa.me/${SUPPORT_WA_DIGITS}?text=${encodeURIComponent(t.waText)}`;

  useEffect(() => {
    document.title =
      lang === "ar" ? "الأسئلة الشائعة — سيل" : "FAQ — Seal";
  }, [lang]);

  return (
    <div className="min-h-dvh flex flex-col bg-[#FBF8F4] text-[#1C1917]">
      <header className="sticky top-0 z-20 px-3 pt-3 md:px-5 md:pt-4">
        <div className="max-w-5xl mx-auto rounded-[16px] bg-white border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.05)] px-4 md:px-6 h-16 flex items-center justify-between gap-2">
          <Link href="/" className="inline-flex items-center gap-2.5 min-h-[44px]">
            <SealMark className="w-9 h-9 rounded-[11px]" priority />
            <span className="font-display text-[20px] font-bold text-[#1C1917]">
              {t.brand}
            </span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/pricing"
              className="hidden sm:inline-flex h-11 px-3 items-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917]"
            >
              {t.navPricing}
            </Link>
            <ThemeToggle />
            <LanguageToggle />
            <Link
              href="/login"
              className="h-11 px-3 inline-flex items-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917]"
            >
              {t.navSignIn}
            </Link>
            <Link
              href="/login?mode=signup"
              className="hidden sm:inline-flex h-11 px-4 items-center rounded-full bg-[#A8532A] text-white text-[14px] font-semibold hover:bg-[#934621] transition-colors"
            >
              {t.navGetStarted}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-5 md:px-8 py-12 md:py-16 space-y-8">
        <div className="space-y-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#A8532A]/10 text-[#8B411F] text-[13px] font-semibold">
            {t.badge}
          </span>
          <h1 className="font-display text-[30px] md:text-[38px] font-bold leading-[1.2]">
            {t.title}
          </h1>
          <p className="text-[16px] text-[#57534E] leading-[1.65]">
            <BidiText text={t.subtitle} lang={lang} />
          </p>
        </div>

        <div className="bg-white rounded-[20px] border border-[#EAE4DC] divide-y divide-[#EAE4DC] overflow-hidden">
          {t.faqs.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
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
                    +
                  </span>
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-[14.5px] leading-[1.7] text-[#57534E]">
                    <BidiText text={item.a} lang={lang} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="rounded-[22px] bg-[#1C1917] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1">
            <h2 className="font-display text-[22px] font-bold">{t.ctaTitle}</h2>
            <p className="text-[14.5px] text-white/75">{t.ctaSub}</p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              href="/login?mode=signup"
              className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[14px] font-semibold"
            >
              {t.ctaPrimary}
            </Link>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-[12px] border border-white/25 bg-white/10 hover:bg-white/15 text-white text-[14px] font-semibold"
            >
              {t.ctaWa}
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 text-[13.5px] text-[#57534E]">
          <Link href="/" className="font-medium hover:text-[#1C1917]">
            {lang === "ar" ? `→ ${t.backHome}` : `← ${t.backHome}`}
          </Link>
          <div className="flex items-center gap-4">
            <a href={`mailto:${SUPPORT_EMAIL}`} className="hover:text-[#1C1917]">
              <bdi dir="ltr">{SUPPORT_EMAIL}</bdi>
            </a>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#1C1917]"
            >
              {t.ctaWa}
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
