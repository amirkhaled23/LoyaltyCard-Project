"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { WalletPassPreview } from "@/components/WalletPassPreview";
import { GooglePassPreview } from "@/components/GooglePassPreview";
import { BidiText } from "@/components/BidiText";
import { qrSvgFor } from "@/lib/qr-svg";
import { walletDesign } from "@/lib/wallet-card";

/**
 * The first screen: the promise on the left, one phone on the right holding the
 * pass a customer actually gets.
 *
 * The pass is not a drawing of the idea. It is WalletPassPreview, the same
 * component the dashboard uses for the Apple card, so the header, the strip, the
 * fields and the QR are the ones a customer sees in Apple Wallet.
 *
 * The tabs swap the shop, because the same card has to work for a barber and a
 * restaurant as well as a café.
 */

/**
 * Each card's body colour is sampled from its own strip, not picked from a
 * palette: the dominant non-neutral tone of the photo, desaturated and deepened
 * until white text clears 9:1 on it. That is how the reference product's cards
 * read - the colour belongs to the picture on the card.
 *
 *   coffee     strip averages warm brown   -> #534733  (white 9.1:1)
 *   salon      red seats dominate the crop -> #703830  (white 9.1:1)
 *   restaurant blue chairs dominate        -> #304A68  (white 9.1:1)
 *
 * Re-sample when a strip changes: the card follows the photo.
 */
const SHOPS = [
  {
    id: "coffee",
    en: "Coffee",
    ar: "كافيه",
    shopName: "Roast & Co.",
    shopNameAr: "روست آند كو",
    memberName: "Mariam",
    memberNameAr: "مريم",
    rewardLabel: "Free coffee",
    rewardLabelAr: "قهوة مجانية",
    count: 6,
    target: 8,
    bg: "#534733",
    strip: "/roast-and-co-strip.jpg",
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
    bg: "#703830",
    strip: "/nakhla-salon-strip.jpg",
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
    bg: "#304A68",
    strip: "/zeit-zaatar-strip.jpg",
  },
] as const;

const copy = {
  en: {
    headline: ["A loyalty card", "your customers keep", "in their wallet."],
    accent: "in their wallet.",
    sub: [
      "They scan the QR at your counter, type a name and a number, and the card is theirs.",
      "No app to download, nothing to print, no card to lose.",
    ],
    promises: [
      "No app to download",
      "Ready in two minutes",
      "Cafés, salons and restaurants",
    ],
    primary: "Start for free",
    secondary: "See how it works",
    tabLabel: "A card for",
    notifTitle: "Wallet",
    notifBody: (n: number, total: number) => `Stamp added · ${n} of ${total}`,
    notifTime: "now",
    walletToggleLabel: "Wallet platform preview",
    appleWallet: "Apple Wallet",
    googleWallet: "Google Wallet",
    tryStamp: "+ Try adding a stamp",
    resetDemo: "Reward ready! Reset demo",
    notifReady: (reward: string) => `Reward ready: ${reward}`,
  },
  ar: {
    headline: ["كارت ولاء لمحلك", "عميلك بيحتفظ بيه", "جوّه محفظته."],
    accent: "جوّه محفظته.",
    sub: [
      "بيمسحوا الكود اللي على الكاشير، بيكتبوا اسمهم ورقمهم، والكارت بيبقى بتاعهم.",
      "مفيش تطبيق يتحمّل، مفيش ورق يتطبع، ومفيش كارت يضيع.",
    ],
    promises: [
      "من غير تطبيق",
      "جاهز في دقيقتين",
      "كافيهات وصالونات ومطاعم",
    ],
    primary: "ابدأ مجانًا",
    secondary: "شوف بيشتغل إزاي",
    tabLabel: "كارت لـ",
    notifTitle: "المحفظة",
    notifBody: (n: number, total: number) => `أضاف ختم · ${n} من ${total}`,
    notifTime: "دلوقتي",
    walletToggleLabel: "معاينة المحفظة",
    appleWallet: "Apple Wallet",
    googleWallet: "Google Wallet",
    tryStamp: "+ جرّب إضافة ختم",
    resetDemo: "المكافأة جاهزة! إعادة التجربة",
    notifReady: (reward: string) => `مكافأتك جاهزة: ${reward}`,
  },
} as const;

export function LandingHero() {
  const { lang } = useLanguage();
  const t = copy[lang];
  const [active, setActive] = useState(0);
  const [walletPlatform, setWalletPlatform] = useState<"apple" | "google">("apple");
  const [extraStamps, setExtraStamps] = useState(0);
  const [notifKey, setNotifKey] = useState(0);
  const shop = SHOPS[active];
  const currentCount = Math.min(shop.target, shop.count + extraStamps);
  const isReady = currentCount >= shop.target;
  const displayReward = lang === "ar" ? shop.rewardLabelAr : shop.rewardLabel;

  // The QR is drawn by the same encoder the pass uses, pointing to a real
  // working page on the live site.
  const qrSvg = useMemo(
    () => qrSvgFor("https://seal-eg.vercel.app/pricing", { margin: 1 }),
    []
  );

  // The Apple pass takes its colours from the same function the pass builder
  // reads, so the preview cannot drift from the card.
  const design = walletDesign({ brand_color: shop.bg });

  return (
    <section className="max-w-5xl mx-auto px-5 md:px-8 pt-6 pb-12 md:pt-10 md:pb-16 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-center md:items-start">
      <div className="md:col-span-7 md:pt-6">
        {lang === "ar" ? (
          // Arabic sets its own line breaks: the English three-line structure
          // leaves a short orphan line at a different measure.
          <h1 className="font-display text-[30px] sm:text-[44px] md:text-[52px] font-bold leading-[1.15] tracking-[-0.01em] text-[#1C1917]">
            {t.headline[0]} {t.headline[1]}{" "}
            <span className="text-[#A8532A] whitespace-nowrap">{t.accent}</span>
          </h1>
        ) : (
          <h1 className="font-display text-[30px] sm:text-[44px] md:text-[52px] font-bold leading-[1.08] tracking-[-0.03em] text-[#1C1917]">
            {t.headline[0]}
            <br />
            {t.headline[1]}
            <br />
            <span className="text-[#A8532A]">{t.accent}</span>
          </h1>
        )}

        <div className="mt-5 space-y-1.5 max-w-[34rem]">
          {t.sub.map((line) => (
            <p key={line} className="text-[15px] sm:text-[17px] text-[#57534E] leading-[1.6]">
              <BidiText text={line} lang={lang} />
            </p>
          ))}
        </div>

        <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
          {t.promises.map((p) => (
            <li key={p} className="inline-flex items-center gap-1.5 text-[13px] sm:text-[14px] text-[#57534E]">
              <span className="w-4 h-4 rounded-full bg-[#A8532A]/10 text-[#A8532A] inline-flex items-center justify-center shrink-0">
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
              {p}
            </li>
          ))}
        </ul>

        <div id="hero-cta" className="mt-7 flex flex-wrap items-center gap-3">
          <Link
            href="/login?mode=signup"
            className="inline-flex items-center justify-center h-[50px] px-7 rounded-[14px] bg-[#A8532A] text-white text-[16px] font-semibold shadow-[0_4px_14px_rgba(168,83,42,0.28)] hover:bg-[#934621] transition-all"
          >
            {t.primary}
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex items-center justify-center h-[50px] px-6 rounded-[14px] bg-white border border-[#EAE4DC] text-[#1C1917] text-[15px] font-medium hover:border-[#A8532A]/40 transition-colors"
          >
            {t.secondary}
          </a>
        </div>
      </div>

      <div className="md:col-span-5">
        <div className="mx-auto w-full max-w-[232px] sm:max-w-[260px] md:max-w-[276px]">
          <PhoneFrame lang={lang} platform={walletPlatform}>
            <div className="relative px-2 pb-2.5 pt-0.5">
              {/* A wallet notification: adapts title to the active platform. */}
              <div key={notifKey} className="seal-notif z-10 mb-1.5">
                <div className="flex items-start gap-2 rounded-[14px] bg-white/95 backdrop-blur border border-[#EAE4DC] px-2.5 py-2 shadow-[0_6px_18px_rgba(28,25,23,0.12)]">
                  <span className="mt-0.5 w-6 h-6 rounded-[7px] bg-[#A8532A] text-white inline-flex items-center justify-center shrink-0">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#1C1917] leading-tight">
                      <bdi dir="ltr">
                        {walletPlatform === "apple" ? "Apple Wallet" : "Google Wallet"}
                      </bdi>
                    </p>
                    <p className="text-[11px] text-[#57534E] leading-tight tabular-nums">
                      {isReady
                        ? t.notifReady(displayReward)
                        : t.notifBody(currentCount, shop.target)}
                    </p>
                  </div>
                  <span className="ms-auto text-[10px] text-[#57534E] shrink-0">
                    {t.notifTime}
                  </span>
                </div>
              </div>

              {walletPlatform === "apple" ? (
                <WalletPassPreview
                  key={`apple-${shop.id}`}
                  shopName={lang === "ar" ? shop.shopNameAr : shop.shopName}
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
                />
              ) : (
                <div className="py-2.5">
                  <GooglePassPreview
                    key={`google-${shop.id}`}
                    shopName={lang === "ar" ? shop.shopNameAr : shop.shopName}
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
                  />
                </div>
              )}
            </div>
          </PhoneFrame>

          {/* Interactive stamp demo + Apple/Google toggle + shop trade switcher */}
          <div className="mt-3 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (isReady) {
                  setExtraStamps(0);
                } else {
                  setExtraStamps((n) => n + 1);
                }
                setNotifKey((k) => k + 1);
              }}
              className={`w-full max-w-[276px] h-11 px-4 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
                isReady
                  ? "bg-[#1C1917] text-white hover:bg-[#322C28]"
                  : "bg-[#A8532A] text-white hover:bg-[#934621]"
              }`}
            >
              {isReady ? t.resetDemo : t.tryStamp}
            </button>

            <div
              role="group"
              aria-label={t.walletToggleLabel}
              className="inline-flex w-full max-w-[276px] items-center justify-center gap-1 p-1 rounded-full bg-white border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.04)]"
            >
              {(["apple", "google"] as const).map((platform) => (
                <button
                  key={platform}
                  type="button"
                  onClick={() => setWalletPlatform(platform)}
                  aria-pressed={walletPlatform === platform}
                  className={`flex-1 h-11 px-3 rounded-full text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    walletPlatform === platform
                      ? "bg-[#1C1917] text-white"
                      : "text-[#57534E] hover:text-[#1C1917]"
                  }`}
                >
                  <bdi dir="ltr">
                    {platform === "apple" ? t.appleWallet : t.googleWallet}
                  </bdi>
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label={t.tabLabel}
              className="inline-flex w-full max-w-[276px] items-center justify-center gap-1 p-1 rounded-full bg-white border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.05),0_6px_16px_rgba(28,25,23,0.06)]"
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
                  className={`flex-1 h-11 px-2.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    i === active
                      ? "bg-[#A8532A] text-white"
                      : "text-[#57534E] hover:text-[#1C1917]"
                  }`}
                >
                  {s[lang]}
                </button>
              ))}
            </div>

            <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 text-[11.5px] text-[#57534E]">
              <span>{lang === "ar" ? "يعمل مع" : "Works with"}</span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white border border-[#EAE4DC] text-[11px] font-semibold text-[#1C1917]">
                <bdi dir="ltr">Apple Wallet</bdi>
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white border border-[#EAE4DC] text-[11px] font-semibold text-[#1C1917]">
                <bdi dir="ltr">Google Wallet</bdi>
              </span>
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
        @media (prefers-reduced-motion: reduce) {
          .seal-notif {
            display: none;
            animation: none;
          }
        }
      `}</style>
    </section>
  );
}

/**
 * The phone itself: a black outer chassis framing a white light-mode Wallet
 * screen so the loyalty card pops crisply; the chrome is the ellipsis and share
 * Apple puts above a pass (or star/menu for Google Wallet).
 */
function PhoneFrame({
  lang,
  platform,
  children,
}: {
  lang: "en" | "ar";
  platform: "apple" | "google";
  children: React.ReactNode;
}) {
  return (
    <div className="relative rounded-[38px] bg-[#1C1917] p-[8px] shadow-[0_20px_50px_rgba(28,25,23,0.22)] ring-1 ring-black/10">
      <div className="relative rounded-[30px] overflow-hidden bg-white">
        {/* Status bar */}
        {/* iOS never mirrors the status bar: the clock stays left and the
            signal and battery stay right, in Arabic as in English. */}
        <div
          dir="ltr"
          className="relative h-9 px-4 flex items-center justify-between text-[#1C1917]"
        >
          <span className="absolute left-1/2 -translate-x-1/2 top-1.5 w-[72px] h-[20px] rounded-full bg-black" />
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
              <span className="relative inline-block w-[18px] h-[9px] rounded-[2.5px] border border-[#1C1917]/50">
                <span className="absolute inset-y-[1px] start-[1px] w-[12px] rounded-[1px] bg-[#1C1917]" />
              </span>
            </span>
          </span>
        </div>

        {/* Wallet chrome above the pass: adapts to Apple Wallet vs Google Wallet */}
        {platform === "google" ? (
          <div
            dir="ltr"
            className={`h-8 px-3.5 flex items-center justify-between text-[#1C1917]/80 ${
              lang === "ar" ? "flex-row-reverse" : ""
            }`}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={lang === "ar" ? "rotate-180" : ""}>
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            <span className="inline-flex items-center gap-4">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="12" cy="5" r="1.8" />
                <circle cx="12" cy="12" r="1.8" />
                <circle cx="12" cy="19" r="1.8" />
              </svg>
            </span>
          </div>
        ) : (
          <div
            dir="ltr"
            className={`h-8 px-3.5 flex items-center justify-between text-[#1C1917]/80 ${
              lang === "ar" ? "flex-row-reverse" : ""
            }`}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={lang === "ar" ? "rotate-180" : ""}>
              <path d="M15 18l-6-6 6-6" />
            </svg>
            <span className="inline-flex items-center gap-4">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="5" cy="12" r="1.7" />
                <circle cx="12" cy="12" r="1.7" />
                <circle cx="19" cy="12" r="1.7" />
              </svg>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 16V4" />
                <path d="M8 8l4-4 4 4" />
                <path d="M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5" />
              </svg>
            </span>
          </div>
        )}

        {children}

        {/* Home indicator */}
        <div className="pt-2 pb-2 flex justify-center">
          <span className="w-[92px] h-[4px] rounded-full bg-[#1C1917]/25" />
        </div>
      </div>
    </div>
  );
}
