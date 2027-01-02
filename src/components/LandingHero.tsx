"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { WalletPassPreview } from "@/components/WalletPassPreview";
import { GooglePassPreview } from "@/components/GooglePassPreview";
import { BidiText } from "@/components/BidiText";
import {
  AppleWalletIcon,
  GoogleWalletIcon,
} from "@/components/landing/WalletBrandIcons";
import { qrSvgFor } from "@/lib/qr-svg";
import { walletDesign } from "@/lib/wallet-card";

const SHOPS = [
  {
    id: "coffee",
    en: "Café",
    ar: "كافيه",
    shopName: "Roast & Co.",
    shopNameAr: "روست آند كو",
    memberName: "Mariam",
    memberNameAr: "مريم",
    rewardLabel: "Free coffee",
    rewardLabelAr: "قهوة مجانية",
    count: 6,
    target: 8,
    bg: "#2D1E18",
    strip: "/roast-and-co-strip.jpg",
    notifEn: (n: number, total: number, left: number) =>
      `+1 stamp! ${n} of ${total} — ${left} more for a free coffee.`,
    notifAr: (n: number, total: number, left: number) =>
      `+1 ختم! معاكِ ${n} من ${total} — فاضل ${left} على قهوتك المجانية.`,
    readyEn: "Reward unlocked! Show this pass for your free coffee.",
    readyAr: "مكافأتك جاهزة — وري الكاشير الكارت واستلمي قهوتك المجانية.",
  },
  {
    id: "salon",
    en: "Salon",
    ar: "صالون",
    shopName: "Nakhla Salon",
    shopNameAr: "صالون نخلة",
    memberName: "Youssef",
    memberNameAr: "يوسف",
    rewardLabel: "Free trim",
    rewardLabelAr: "حلاقة مجانية",
    count: 4,
    target: 6,
    bg: "#6B2D38",
    strip: "/nakhla-salon-strip.jpg",
    notifEn: (n: number, total: number, left: number) =>
      `+1 stamp! ${n} of ${total} — ${left} more for a free trim.`,
    notifAr: (n: number, total: number, left: number) =>
      `+1 ختم! معاك ${n} من ${total} — فاضل ${left} على حلاقة مجانية.`,
    readyEn: "Reward unlocked! Show this pass for your free trim.",
    readyAr: "مكافأتك جاهزة — وري الكاشير الكارت واستلم حلاقتك المجانية.",
  },
  {
    id: "restaurant",
    en: "Restaurant",
    ar: "مطعم",
    shopName: "Zeit & Zaatar",
    shopNameAr: "زيت وزعتر",
    memberName: "Hana",
    memberNameAr: "هناء",
    rewardLabel: "Free mezze",
    rewardLabelAr: "مزة مجانية",
    count: 7,
    target: 10,
    bg: "#1B4332",
    strip: "/zeit-zaatar-strip.jpg",
    notifEn: (n: number, total: number, left: number) =>
      `+1 stamp! ${n} of ${total} — ${left} more for a free mezze.`,
    notifAr: (n: number, total: number, left: number) =>
      `+1 ختم! معاكِ ${n} من ${total} — فاضل ${left} على مزة مجانية.`,
    readyEn: "Reward unlocked! Show this pass for your free mezze.",
    readyAr: "مكافأتك جاهزة — وري الكاشير الكارت واستلمي المزّة المجانية.",
  },
] as const;

function ShopBrandGlyph({ id }: { id: "coffee" | "salon" | "restaurant" }) {
  if (id === "coffee") {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
        <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
        <line x1="6" y1="2" x2="6" y2="4" />
        <line x1="10" y1="2" x2="10" y2="4" />
        <line x1="14" y1="2" x2="14" y2="4" />
      </svg>
    );
  }
  if (id === "salon") {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="6" cy="6" r="3" />
        <circle cx="6" cy="18" r="3" />
        <line x1="20" y1="4" x2="8.12" y2="15.88" />
        <line x1="14.47" y1="14.48" x2="20" y2="20" />
        <line x1="8.12" y1="8.12" x2="12" y2="12" />
      </svg>
    );
  }
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
      <path d="M7 2v20" />
      <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
    </svg>
  );
}

const copy = {
  en: {
    headlineStart: "Turn Every Visit Into a",
    headlineAccent: "Reason to Come Back.",
    sub: "Create digital loyalty cards, reward your customers, and bring them back — for cafes, salons and restaurants in Egypt.",
    primary: "Start Free Trial",
    secondary: "Explore Live Demo",
    shopDemo: "30s shop demo",
    pricePrefix: "399 EGP",
    priceRest: " / month, 14 days free, no card needed",
    tabLabel: "Preview",
    notifTime: "now",
    walletToggleLabel: "Wallet platform preview",
    appleWallet: "Apple Wallet",
    googleWallet: "Google Wallet",
    tryStamp: "+ Try adding a stamp",
    resetDemo: "Reward unlocked — Reset preview",
    liveNote: "Interactive product preview · Tap to stamp",
  },
  ar: {
    headlineStart: "حوّل كل زيارة",
    headlineAccent: "لسبب يخلي عميلك يرجع.",
    sub: "اصنع كروت ولاء رقمية، كافئ عملاءك، ورجّعهم تاني — للكافيهات والصالونات والمطاعم في مصر.",
    primary: "ابدأ التجربة المجانية",
    secondary: "جرّب الديمو الحي",
    shopDemo: "ديمو محلك في 30 ثانية",
    pricePrefix: "399 ج.م",
    priceRest: " / شهرياً، 14 يوم مجاناً، بدون كارت",
    tabLabel: "معاينة",
    notifTime: "الآن",
    walletToggleLabel: "معاينة منصة المحفظة",
    appleWallet: "Apple Wallet",
    googleWallet: "Google Wallet",
    tryStamp: "+ جرّب إضافة ختم",
    resetDemo: "المكافأة جاهزة — إعادة التجربة",
    liveNote: "معاينة تفاعلية للمنتج · اضغط لتجربة الختم",
  },
} as const;

export function LandingHero() {
  const { lang } = useLanguage();
  const t = copy[lang];
  const [active, setActive] = useState(0);
  // Apple Wallet MUST open selected by default across the landing page.
  const [walletPlatform, setWalletPlatform] = useState<"apple" | "google">("apple");
  const [extraStamps, setExtraStamps] = useState(0);
  const [notifKey, setNotifKey] = useState(0);
  const tiltRef = useRef<HTMLDivElement | null>(null);

  function handlePhonePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || !tiltRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    const rotY = (nx * 7).toFixed(2);
    const rotX = (-ny * 7).toFixed(2);
    tiltRef.current.style.setProperty("--tilt-x", `${rotX}deg`);
    tiltRef.current.style.setProperty("--tilt-y", `${rotY}deg`);
  }

  function handlePhonePointerLeave() {
    if (!tiltRef.current) return;
    tiltRef.current.style.setProperty("--tilt-x", "0deg");
    tiltRef.current.style.setProperty("--tilt-y", "0deg");
  }

  const shop = SHOPS[active];
  const currentCount = Math.min(shop.target, shop.count + extraStamps);
  const remaining = Math.max(0, shop.target - currentCount);
  const isReady = currentCount >= shop.target;
  const displayReward = lang === "ar" ? shop.rewardLabelAr : shop.rewardLabel;
  const displayShopName = lang === "ar" ? shop.shopNameAr : shop.shopName;
  const notifMessage = isReady
    ? lang === "ar"
      ? shop.readyAr
      : shop.readyEn
    : lang === "ar"
      ? shop.notifAr(currentCount, shop.target, remaining)
      : shop.notifEn(currentCount, shop.target, remaining);

  const qrSvg = useMemo(
    () => qrSvgFor("https://seal-eg.vercel.app/c/R_KIsgX9t-8QFsxC", { margin: 1 }),
    []
  );
  const design = useMemo(() => walletDesign({ brand_color: shop.bg }), [shop.bg]);

  // Warm the secondary industry strips during idle time so switching Café /
  // Salon / Restaurant is instant without competing with the hero LCP fetch.
  useEffect(() => {
    const urls = SHOPS.slice(1).map((s) => s.strip);
    const load = () => {
      for (const url of urls) {
        const img = new window.Image();
        img.src = url;
      }
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(load, { timeout: 1200 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(load, 150);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <section className="relative overflow-x-clip border-b border-[#E7DFD6]">
      <div className="max-w-[1152px] mx-auto px-5 md:px-8 pt-8 pb-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Copy Column */}
        <div className="lg:col-span-6 space-y-6">
          <h1
            className={`landing-hero-h1 font-display max-w-[672px] text-[36px] sm:text-[48px] lg:text-[56px] font-bold text-[#24211F] ${
              lang === "ar"
                ? "leading-[1.35] tracking-normal"
                : "leading-[1.07] lg:leading-[60px] tracking-[-0.03em]"
            }`}
          >
            {t.headlineStart}{" "}
            <span className="text-[#A8532A]">{t.headlineAccent}</span>
          </h1>

          <p className="text-[16px] leading-[26px] text-[#5C554E] max-w-[576px]">
            <BidiText text={t.sub} lang={lang} />
          </p>

          <div
            id="hero-cta"
            className="pt-1 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3"
          >
            <Link
              href="/login?mode=signup"
              className="w-full sm:w-auto inline-flex items-center justify-center h-11 md:h-12 px-6 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold shadow-[0_6px_20px_rgba(168,83,42,0.24)] transition-all hover:-translate-y-px"
            >
              {t.primary}
            </Link>
            <Link
              href="/demo"
              className="w-full sm:w-auto inline-flex items-center justify-center h-11 md:h-12 px-6 rounded-[12px] bg-transparent md:bg-white border border-[#E7DFD6] hover:border-[#A8532A]/45 text-[#24211F] text-[15px] font-semibold transition-colors"
            >
              {t.secondary}
            </Link>
          </div>

          <p className="text-[14px] leading-[22px] text-[#5C554E]">
            <strong className="font-semibold text-[#24211F]">
              {t.pricePrefix}
            </strong>
            {t.priceRest}
          </p>
        </div>

        {/* Right Product Presentation — Apple Wallet First */}
        <div className="lg:col-span-6 flex flex-col items-center">
          <div className="relative w-full max-w-[292px] sm:max-w-[306px]">
            {/* Mobile-only business selector ABOVE the card it controls */}
            <div
              role="group"
              aria-label={t.tabLabel}
              className="flex lg:hidden w-full items-center gap-1 p-1 mb-3 rounded-full bg-white border border-[#E7DFD6]"
            >
              {SHOPS.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActive(i);
                    setExtraStamps(0);
                    setNotifKey((k) => k + 1);
                  }}
                  aria-pressed={i === active}
                  className={`flex-1 h-8 px-2 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                    i === active
                      ? "bg-[#A8532A] text-white"
                      : "text-[#5C554E] hover:text-[#24211F]"
                  }`}
                >
                  {s[lang]}
                </button>
              ))}
            </div>

            {/* Interactive stage: warm ambient halo + float + subtle 3D tilt + breathing shadow */}
            <div
              className="relative"
              style={{ perspective: "1100px" }}
              onPointerMove={handlePhonePointerMove}
              onPointerLeave={handlePhonePointerLeave}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-2 inset-y-8 -z-10 rounded-full bg-[#A8532A]/[0.16] dark:bg-[#A8532A]/[0.24] blur-3xl"
              />

              <div className="seal-phone-float">
                <div ref={tiltRef} className="seal-phone-tilt">
                  <PhoneFrame lang={lang} platform={walletPlatform}>
                    <div className="px-2.5 pb-2.5 pt-0.5 space-y-2 transition-opacity duration-200">
                      {/* Notification banner with restored seal-drop animation */}
                      <div
                        key={notifKey}
                        className="seal-notif z-10 rounded-[12px] bg-[#F7F3EF] border border-[#E7DFD6] px-2.5 py-2 shadow-[0_4px_12px_rgba(36,33,31,0.08)]"
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className="w-8 h-8 rounded-[12px] text-white inline-flex items-center justify-center shrink-0 mt-0.5"
                            style={{ backgroundColor: shop.bg }}
                          >
                            <ShopBrandGlyph id={shop.id} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="text-[12px] leading-[16px] font-bold text-[#24211F] truncate">
                                {displayShopName}
                              </p>
                              <span className="text-[11px] text-[#78716C] shrink-0">
                                {t.notifTime}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#3A3531] leading-[1.35] tabular-nums">
                              {notifMessage}
                            </p>
                          </div>
                        </div>
                      </div>

                      {walletPlatform === "apple" ? (
                        <div className="rounded-[18px] shadow-[0_10px_24px_-10px_rgba(36,33,31,0.38)]">
                          <WalletPassPreview
                            shopName={displayShopName}
                            logoUrl={null}
                            stripUrl={shop.strip}
                            memberName={lang === "ar" ? shop.memberNameAr : shop.memberName}
                            rewardLabel={displayReward}
                            count={currentCount}
                            target={shop.target}
                            mode="stamps"
                            bg={design.bg}
                            fg={design.fg}
                            labelColor={design.label}
                            qrSvg={qrSvg}
                            lang={lang}
                            code="4021 8837 1190"
                            priority
                            initialWidthPx={270}
                          />
                        </div>
                      ) : (
                        <div className="py-1">
                          <div className="rounded-[18px] shadow-[0_10px_24px_-10px_rgba(36,33,31,0.28)]">
                            <GooglePassPreview
                              shopName={displayShopName}
                              logoUrl={null}
                              stripUrl={shop.strip}
                              memberName={lang === "ar" ? shop.memberNameAr : shop.memberName}
                              rewardLabel={displayReward}
                              count={currentCount}
                              target={shop.target}
                              mode="stamps"
                              bg={design.bg}
                              qrSvg={qrSvg}
                              code="4021 8837 1190"
                              lang={lang}
                              priority
                              initialWidthPx={270}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </PhoneFrame>
                </div>
              </div>

              <div
                aria-hidden="true"
                className="seal-phone-shadow pointer-events-none mx-auto mt-3 h-4 w-[76%] rounded-full bg-[#24211F]/[0.18] dark:bg-black/50 blur-md"
              />
            </div>

            {/* Controls underneath mockup */}
            <div className="mt-4 flex flex-col items-center gap-2.5">
              {/* Wallet Selector — Apple Wallet FIRST with official-style icons */}
              <div
                role="group"
                aria-label={t.walletToggleLabel}
                className="grid grid-cols-2 w-full items-center gap-1 p-1 rounded-[12px] bg-white border border-[#E7DFD6] shadow-[0_2px_8px_rgba(36,33,31,0.04)]"
              >
                {(["apple", "google"] as const).map((platform) => {
                  const selected = walletPlatform === platform;
                  return (
                    <button
                      key={platform}
                      type="button"
                      onClick={() => setWalletPlatform(platform)}
                      aria-pressed={selected}
                      className={`h-10 px-2.5 rounded-[12px] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                        selected
                          ? "bg-[#24211F] text-white shadow-[0_2px_6px_rgba(36,33,31,0.18)]"
                          : "text-[#5C554E] hover:text-[#24211F] hover:bg-[#F7F3EF]"
                      }`}
                    >
                      {platform === "apple" ? (
                        <AppleWalletIcon className="w-[20px] h-[17px] shrink-0" />
                      ) : (
                        <GoogleWalletIcon className="w-[20px] h-[17px] shrink-0" />
                      )}
                      <bdi dir="ltr">
                        {platform === "apple" ? t.appleWallet : t.googleWallet}
                      </bdi>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setExtraStamps((n) => (isReady ? 0 : n + 1));
                  setNotifKey((k) => k + 1);
                }}
                className="w-full h-10 px-4 rounded-[12px] text-[14px] font-semibold transition-colors cursor-pointer bg-transparent border border-[#E7DFD6] text-[#A8532A] hover:bg-[#A8532A]/5"
              >
                {isReady ? t.resetDemo : t.tryStamp}
              </button>

              {/* Desktop business selector — restored underneath the phone mockup */}
              <div
                role="group"
                aria-label={t.tabLabel}
                className="hidden lg:inline-flex w-full items-center justify-center gap-1 p-1 rounded-full bg-white border border-[#E7DFD6] shadow-[0_1px_2px_rgba(28,25,23,0.05),0_6px_16px_rgba(28,25,23,0.06)]"
              >
                {SHOPS.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setActive(i);
                      setExtraStamps(0);
                      setNotifKey((k) => k + 1);
                    }}
                    aria-pressed={i === active}
                    className={`flex-1 h-8 px-2.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      i === active
                        ? "bg-[#A8532A] text-white"
                        : "text-[#5C554E] hover:text-[#24211F]"
                    }`}
                  >
                    {s[lang]}
                  </button>
                ))}
              </div>

              <p className="text-[12px] leading-[18px] text-[#78716C] text-center">{t.liveNote}</p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .seal-notif {
          animation: seal-drop 9s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }
        @keyframes seal-drop {
          0% {
            transform: translateY(-130%);
            opacity: 0;
          }
          8% {
            transform: translateY(0);
            opacity: 1;
          }
          78% {
            transform: translateY(0);
            opacity: 1;
          }
          90% {
            transform: translateY(-130%);
            opacity: 0;
          }
          100% {
            transform: translateY(-130%);
            opacity: 0;
          }
        }
        .seal-phone-float {
          animation: seal-phone-float 6s ease-in-out infinite;
          will-change: transform;
        }
        .seal-phone-tilt {
          transform: rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg));
          transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
          transform-style: preserve-3d;
          will-change: transform;
        }
        .seal-phone-shadow {
          animation: seal-shadow-breathe 6s ease-in-out infinite;
          will-change: transform, opacity;
        }
        @keyframes seal-phone-float {
          0%, 100% {
            transform: translate3d(0, 0, 0);
          }
          50% {
            transform: translate3d(0, -9px, 0);
          }
        }
        @keyframes seal-shadow-breathe {
          0%, 100% {
            transform: scaleX(1);
            opacity: 0.9;
          }
          50% {
            transform: scaleX(0.88);
            opacity: 0.55;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .seal-notif {
            display: none;
            animation: none;
          }
          .seal-phone-float,
          .seal-phone-shadow {
            animation: none;
          }
          .seal-phone-tilt {
            transform: none;
            transition: none;
          }
        }
      `}</style>
    </section>
  );
}

function PhoneFrame({
  lang,
  platform,
  children,
}: {
  lang: "en" | "ar";
  platform: "apple" | "google";
  children: React.ReactNode;
}) {
  const isApple = platform === "apple";
  return (
    <div className="relative rounded-[40px] bg-[#1A1715] p-[9px] shadow-[0_30px_68px_-16px_rgba(36,33,31,0.34),0_12px_26px_-10px_rgba(36,33,31,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] ring-1 ring-[#3A332E]/70 dark:ring-white/15">
      {/* Sculpted side hardware buttons */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[3px] top-[78px] h-5 w-[3px] rounded-l-[2px] bg-[#2F2A26]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[3px] top-[112px] h-9 w-[3px] rounded-l-[2px] bg-[#2F2A26]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[3px] top-[156px] h-9 w-[3px] rounded-l-[2px] bg-[#2F2A26]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-[3px] top-[124px] h-14 w-[3px] rounded-r-[2px] bg-[#2F2A26]"
      />
      <div
        className={`preserve-light relative rounded-[31px] overflow-hidden transition-colors duration-200 ${
          isApple ? "bg-[#F4F1ED]" : "bg-white"
        }`}
      >
        {/* Status bar — Dynamic Island for Apple, Punch-hole for Android */}
        <div
          dir="ltr"
          className="relative h-9 px-4 flex items-center justify-between text-[#24211F]"
        >
          {isApple ? (
            <span className="absolute left-1/2 -translate-x-1/2 top-1.5 w-[74px] h-[20px] rounded-full bg-black transition-all duration-200" />
          ) : (
            <span className="absolute left-1/2 -translate-x-1/2 top-2.5 w-[10px] h-[10px] rounded-full bg-[#1F1F1F] transition-all duration-200" />
          )}
          <span className="text-[11px] font-semibold tabular-nums">9:41</span>
          <span className="inline-flex items-center gap-1.5">
            <svg width="13" height="9" viewBox="0 0 18 12" fill="currentColor" aria-hidden="true">
              <rect x="0" y="8" width="3" height="4" rx="1" />
              <rect x="5" y="6" width="3" height="6" rx="1" />
              <rect x="10" y="3" width="3" height="9" rx="1" />
              <rect x="15" y="0" width="3" height="12" rx="1" opacity="0.35" />
            </svg>
            <svg width="13" height="10" viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d="M1 4.2a10 10 0 0 1 14 0" />
              <path d="M4 7.2a6 6 0 0 1 8 0" />
              <path d="M6.8 10a2.6 2.6 0 0 1 2.4 0" />
            </svg>
            <span className="inline-flex items-center gap-0.5">
              <span className="text-[9px] font-semibold tabular-nums">80</span>
              <span className="relative inline-block w-[18px] h-[9px] rounded-[2.5px] border border-[#24211F]/50">
                <span className="absolute inset-y-[1px] start-[1px] w-[12px] rounded-[1px] bg-[#24211F]" />
              </span>
            </span>
          </span>
        </div>

        {/* App chrome header with real platform icon */}
        <div
          dir="ltr"
          className={`h-8 px-3.5 flex items-center justify-between text-[#24211F]/80 ${
            lang === "ar" ? "flex-row-reverse" : ""
          }`}
        >
          <span className="text-[11px] font-semibold text-[#5C554E] w-7">
            {isApple ? (lang === "ar" ? "تم" : "Done") : "←"}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-tight text-[#24211F]">
            {isApple ? (
              <AppleWalletIcon className="w-[15px] h-[13px]" />
            ) : (
              <GoogleWalletIcon className="w-[15px] h-[13px]" />
            )}
            <span>{isApple ? "Apple Wallet" : "Google Wallet"}</span>
          </span>
          <span className="w-7 flex justify-end">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="5" cy="12" r="1.7" />
              <circle cx="12" cy="12" r="1.7" />
              <circle cx="19" cy="12" r="1.7" />
            </svg>
          </span>
        </div>

        {children}

        <div className="pt-2 pb-2 flex justify-center">
          <span className="w-[90px] h-[4px] rounded-full bg-[#24211F]/20" />
        </div>
      </div>
    </div>
  );
}
