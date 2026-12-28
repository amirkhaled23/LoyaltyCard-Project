"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { GooglePassPreview } from "@/components/GooglePassPreview";
import { qrSvgFor } from "@/lib/qr-svg";

/**
 * The first screen: the promise on the left, one phone on the right holding the
 * pass a customer actually gets.
 *
 * The pass is not a drawing of the idea. It is GooglePassPreview, the same
 * component that draws the card on the wallet page, fed the fields the pass is
 * built from - so the layout, the type sizes and the QR are the ones a customer
 * sees in Google Wallet.
 *
 * The tabs swap the shop, because the same card has to work for a barber and a
 * restaurant as well as a café.
 */

const SHOPS = [
  {
    id: "coffee",
    en: "Coffee",
    ar: "كافيه",
    shopName: "Roast & Co.",
    memberName: "Mariam",
    rewardLabel: "Free coffee",
    count: 6,
    target: 8,
    bg: "#A8532A",
  },
  {
    id: "salon",
    en: "Salon",
    ar: "صالون",
    shopName: "Nakhla Salon",
    memberName: "Youssef",
    rewardLabel: "Free trim",
    count: 4,
    target: 6,
    bg: "#8A5A44",
  },
  {
    id: "restaurant",
    en: "Restaurant",
    ar: "مطعم",
    shopName: "Zeit & Zaatar",
    memberName: "Hana",
    rewardLabel: "Free mezze",
    count: 7,
    target: 10,
    bg: "#7A4A1E",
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
    tryLink: "Try a real card from a Seal shop",
    notifTitle: "Your card",
    notifBody: (n: number, total: number) => `Stamp added · ${n} of ${total}`,
    notifTime: "now",
  },
  ar: {
    headline: ["كارت ولاء", "عملاؤك بيحتفظوا بيه", "جوّه محفظتهم."],
    accent: "جوّه محفظتهم.",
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
    secondary: "شوف إزاي بيشتغل",
    tabLabel: "كارت لـ",
    tryLink: "جرّب كارت حقيقي من محل على سيل",
    notifTitle: "كارتك",
    notifBody: (n: number, total: number) => `اتضاف ختم · ${n} من ${total}`,
    notifTime: "دلوقتي",
  },
} as const;

export function LandingHero() {
  const { lang } = useLanguage();
  const t = copy[lang];
  const [active, setActive] = useState(0);
  const shop = SHOPS[active];

  // The QR is drawn by the same encoder the pass uses. The token is a sample, so
  // the code is real but points at a demo card rather than a live member.
  const qrSvg = useMemo(
    () => qrSvgFor("https://stamp-eg.vercel.app/c/demo-card-token", { margin: 1 }),
    []
  );

  return (
    <section className="max-w-5xl mx-auto px-5 md:px-8 pt-10 pb-16 md:pt-16 md:pb-24 grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-14 items-center">
      <div className="md:col-span-7">
        <h1 className="font-display text-[34px] sm:text-[44px] md:text-[52px] font-bold leading-[1.08] tracking-[-0.03em] text-[#1C1917]">
          {t.headline[0]}
          <br />
          {t.headline[1]}
          <br />
          <span className="text-[#A8532A]">{t.accent}</span>
        </h1>

        <div className="mt-6 space-y-1.5 max-w-[30rem]">
          {t.sub.map((line) => (
            <p key={line} className="text-[16px] sm:text-[17px] text-[#57534E] leading-[1.6]">
              {line}
            </p>
          ))}
        </div>

        <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
          {t.promises.map((p) => (
            <li key={p} className="inline-flex items-center gap-1.5 text-[14px] text-[#57534E]">
              <span className="w-4 h-4 rounded-full bg-[#A8532A]/10 text-[#A8532A] inline-flex items-center justify-center shrink-0">
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
              {p}
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/login"
            className="inline-flex items-center justify-center h-[52px] px-7 rounded-[14px] bg-[#A8532A] text-white text-[16px] font-semibold shadow-[0_4px_14px_rgba(168,83,42,0.28)] hover:bg-[#934621] transition-all"
          >
            {t.primary}
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex items-center justify-center h-[52px] px-6 rounded-[14px] bg-white border border-[#EAE4DC] text-[#1C1917] text-[15px] font-medium hover:border-[#A8532A]/40 transition-colors"
          >
            {t.secondary}
          </a>
        </div>
      </div>

      <div className="md:col-span-5">
        <div className="mx-auto w-full max-w-[320px]">
          <PhoneFrame>
            <div className="relative h-full w-full bg-[#F5EFE7] px-3.5 pt-9 pb-4 overflow-hidden">
              {/* The card itself, redrawn for whichever shop is selected */}
              <div className="relative">
                <GooglePassPreview
                  key={shop.id}
                  shopName={shop.shopName}
                  logoUrl={null}
                  stripUrl={null}
                  memberName={shop.memberName}
                  rewardLabel={shop.rewardLabel}
                  count={shop.count}
                  target={shop.target}
                  mode="stamps"
                  bg={shop.bg}
                  qrSvg={qrSvg}
                />

                {/* The card announcing its own change: this is the pass updating,
                    not a message we send. It is hidden entirely for anyone who
                    asked their system to reduce motion. */}
                <div className="seal-notif absolute inset-x-1 top-0">
                  <div className="flex items-start gap-2.5 rounded-[16px] bg-white/95 backdrop-blur px-3 py-2.5 shadow-[0_6px_18px_rgba(28,25,23,0.16)]">
                    <span className="mt-0.5 w-6 h-6 rounded-[8px] bg-[#A8532A] text-white inline-flex items-center justify-center shrink-0">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#1C1917] leading-tight">
                        {t.notifTitle}
                      </p>
                      <p className="text-[11px] text-[#57534E] leading-tight tabular-nums">
                        {t.notifBody(shop.count, shop.target)}
                      </p>
                    </div>
                    <span className="ms-auto text-[10px] text-[#8A817A] shrink-0">
                      {t.notifTime}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </PhoneFrame>

          {/* One tab per kind of shop: the same card, a different trade */}
          <div className="mt-5 flex items-center justify-center">
            <div className="inline-flex items-center gap-0.5 p-1 rounded-full bg-white border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.05)]">
              {SHOPS.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActive(i)}
                  aria-pressed={i === active}
                  className={`h-8 px-3.5 rounded-full text-[13px] font-medium transition-colors ${
                    i === active
                      ? "bg-[#A8532A] text-white"
                      : "text-[#57534E] hover:text-[#1C1917]"
                  }`}
                >
                  {s[lang]}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3.5 text-center">
            <Link
              href="/c/demo-card-token"
              className="text-[13px] font-medium text-[#A8532A] hover:underline"
            >
              {t.tryLink} <span aria-hidden="true">→</span>
            </Link>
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

function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative rounded-[42px] bg-[#1C1917] p-[9px] shadow-[0_20px_50px_rgba(28,25,23,0.22)]">
      <div className="relative rounded-[34px] overflow-hidden bg-[#F5EFE7] aspect-[9/17.5]">
        {/* status bar */}
        <div className="absolute inset-x-0 top-0 h-8 flex items-center justify-between px-5 text-[10px] font-semibold text-[#1C1917]/70">
          <span>9:41</span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-2 rounded-[2px] bg-[#1C1917]/50" />
            <span className="w-4 h-2 rounded-[2px] bg-[#1C1917]/70" />
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}
