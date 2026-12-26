"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { brandDeep, hexWithAlpha, textOnBrand } from "@/lib/color";
import { GiftIcon, StampGrid } from "@/components/StampGrid";
import { useLanguage, type Language } from "@/lib/i18n";

interface CardState {
  shop_name: string;
  brand_color: string;
  logo_url: string | null;
  member_name: string;
  stamps: number;
  reward_target: number;
  reward_label: string;
  created_at: string;
}

const MONTHS: Record<Language, string[]> = {
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
  ar: [
    "يناير",
    "فبراير",
    "مارس",
    "أبريل",
    "مايو",
    "يونيو",
    "يوليو",
    "أغسطس",
    "سبتمبر",
    "أكتوبر",
    "نوفمبر",
    "ديسمبر",
  ],
};

const STAMP_MESSAGES: Record<Language, string[]> = {
  en: [
    "Nice to see you! A new stamp is on your card",
    "One more stamp on the way to your reward",
    "Stamp added — enjoy your visit",
    "Every visit brings your reward closer",
  ],
  ar: [
    "منورنا النهاردة! زاد لك ختم جديد",
    "أحلى قهوة ليك! كمل طريقك للمكافأة",
    "ختم جديد اتضاف! نورت الكافيه",
    "كل زيارة بتقربك من هديتك",
  ],
};

const BALLOONS = [
  { left: 6, size: 16, delay: 0, duration: 1700, color: "#E8B04B" },
  { left: 16, size: 12, delay: 220, duration: 1500, color: "#D96C6C" },
  { left: 26, size: 18, delay: 90, duration: 1900, color: "#7BAE7F" },
  { left: 36, size: 13, delay: 340, duration: 1600, color: "#6C8CD9" },
  { left: 45, size: 15, delay: 150, duration: 1800, color: "#E8B04B" },
  { left: 55, size: 12, delay: 400, duration: 1450, color: "#C77DBB" },
  { left: 64, size: 17, delay: 60, duration: 1850, color: "#D96C6C" },
  { left: 74, size: 13, delay: 280, duration: 1550, color: "#7BAE7F" },
  { left: 84, size: 16, delay: 120, duration: 1750, color: "#6C8CD9" },
  { left: 92, size: 12, delay: 360, duration: 1650, color: "#E8B04B" },
  { left: 11, size: 14, delay: 480, duration: 1950, color: "#C77DBB" },
  { left: 69, size: 14, delay: 520, duration: 1500, color: "#D96C6C" },
];

const copy = {
  en: {
    welcome: (name: string) => `Welcome, ${name}`,
    memberSince: (when: string) => `Member since ${when}`,
    remaining: (n: number, reward: string) =>
      n === 1 ? `1 stamp to go for ${reward}` : `${n} stamps to go for ${reward}`,
    rewardReady: "Your reward is ready!",
    rewardHint: "Tell the staff to redeem it",
    showCode: "Show this code to staff",
    walletOff: "Wallet passes aren't live yet — your browser card always works",
    homeScreen: "Add the card to your home screen",
    sheetTitle: "Add the card to your home screen",
    sheetIos: "iPhone: tap Share, then “Add to Home Screen”.",
    sheetAndroid: "Android: tap the ⋮ menu, then “Add to Home screen”.",
    footer: "Stamp · Digital loyalty card",
    directions: "Get directions",
    offline: "You're offline — this is the last saved version of your card",
    redeemed: "Reward redeemed — a new card has started",
    close: "Close",
    switchTo: "عربي",
    switchLabel: "Switch to Arabic",
    stampToast: (stamps: number, target: number) =>
      stamps >= target
        ? "Your reward is ready!"
        : target - stamps === 1
        ? "Almost there — one stamp left"
        : STAMP_MESSAGES.en[stamps % STAMP_MESSAGES.en.length],
  },
  ar: {
    welcome: (name: string) => `أهلاً ${name}`,
    memberSince: (when: string) => `عضو من ${when}`,
    remaining: (n: number, reward: string) =>
      n === 1 ? `باقي ختم واحد على ${reward}` : `باقي ${n} أختام على ${reward}`,
    rewardReady: "مبروك! مكافأتك جاهزة",
    rewardHint: "قول للموظف يستخدمها",
    showCode: "ورّي الكود للموظف",
    walletOff: "المحفظة لسه مش مفعّلة — كارتك في المتصفح شغال",
    homeScreen: "أضف الكارت للشاشة الرئيسية",
    sheetTitle: "ضيف الكارت على شاشتك",
    sheetIos: "آيفون: دوس على زرار المشاركة، وبعدين «إضافة إلى الشاشة الرئيسية».",
    sheetAndroid:
      "أندرويد: دوس على النقط التلاتة، وبعدين «إضافة إلى الشاشة الرئيسية».",
    footer: "ستامب · بطاقة ولاء رقمية",
    directions: "الاتجاهات",
    offline: "النت واقف — ده آخر شكل محفوظ من كارتك",
    redeemed: "اتسجلت مكافأتك — كارت جديد بدأ",
    close: "إغلاق",
    switchTo: "EN",
    switchLabel: "Switch to English",
    stampToast: (stamps: number, target: number) =>
      stamps >= target
        ? "مبروك! مكافأتك جاهزة"
        : target - stamps === 1
        ? "هانت! فاضل ختم واحد على مكافأتك"
        : STAMP_MESSAGES.ar[stamps % STAMP_MESSAGES.ar.length],
  },
};

function AppleGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.56-1.702" />
    </svg>
  );
}

function GoogleGlyph() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 8.5A2.5 2.5 0 0 1 6 6h11a2 2 0 0 1 2 2v1.5" />
      <path d="M3.5 8.5v9A2.5 2.5 0 0 0 6 20h12.5a2 2 0 0 0 2-2v-8.5" />
      <path d="M16.5 13.2h4v4.8h-4a2.4 2.4 0 0 1 0-4.8Z" />
    </svg>
  );
}

function ShareGlyph() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12" />
      <path d="m7.5 7.5 4.5-4.5 4.5 4.5" />
      <path d="M5 14v5.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V14" />
    </svg>
  );
}

export function CardView({
  token,
  initialState,
  qrSvg,
  memberCode,
  shopAddress,
  shopHours,
  directionsUrl,
  walletEnabled,
}: {
  token: string;
  initialState: CardState;
  qrSvg: string;
  memberCode: string;
  shopAddress: string;
  shopHours: string;
  directionsUrl: string;
  walletEnabled: boolean;
}) {
  const { lang, toggleLang } = useLanguage();
  const t = copy[lang];
  const langRef = useRef(lang);
  langRef.current = lang;
  const [state, setState] = useState<CardState>(initialState);
  const [offline, setOffline] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "redeem" } | null>(
    null
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  const [qrPulse, setQrPulse] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const celebrateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [walletBusy, setWalletBusy] = useState(false);
  const prevStamps = useRef(initialState.stamps);
  const failedFetches = useRef(0);
  const loadedOnce = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pulseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(text: string, tone: "ok" | "redeem", ms: number) {
    setToast({ text, tone });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), ms);
  }

  // The service worker keeps the last known card so it still opens offline.
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (pulseTimer.current) clearTimeout(pulseTimer.current);
      if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    const fetchLatest = async () => {
      try {
        const res = await fetch(`/api/card/${encodeURIComponent(token)}`, {
          cache: "no-store",
        });
        if (res.ok && active) {
          failedFetches.current = 0;
          loadedOnce.current = true;
          setOffline(false);
          const next = (await res.json()) as CardState;
          const wasReady = prevStamps.current >= state.reward_target;
          if (next.stamps > prevStamps.current) {
            showToast(
              copy[langRef.current].stampToast(next.stamps, next.reward_target),
              "ok",
              4000
            );
          } else if (next.stamps < prevStamps.current) {
            showToast(copy[langRef.current].redeemed, "redeem", 2500);
            // Once per redemption: balloons over the card for ~2 seconds.
            setCelebrate(true);
            if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
            celebrateTimer.current = setTimeout(() => setCelebrate(false), 2200);
          }
          if (!wasReady && next.stamps >= next.reward_target) {
            setQrPulse(true);
            if (pulseTimer.current) clearTimeout(pulseTimer.current);
            pulseTimer.current = setTimeout(() => setQrPulse(false), 700);
          }
          prevStamps.current = next.stamps;
          setState(next);
        }
      } catch {
        // A live response always wins: the offline banner only shows after two
        // real fetch failures in a row on a page that had already loaded.
        if (active) {
          failedFetches.current += 1;
          if (loadedOnce.current && failedFetches.current >= 2) setOffline(true);
        }
      }
    };

    const channel = supabase
      .channel(`card-${token}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "members",
          filter: `card_token=eq.${token}`,
        },
        () => {
          void fetchLatest();
        }
      )
      .subscribe();

    const poll = setInterval(() => {
      void fetchLatest();
    }, 5000);

    return () => {
      active = false;
      clearInterval(poll);
      void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const brand = state.brand_color || "#A8532A";
  const deep = brandDeep(brand);
  const on = textOnBrand(brand);
  const remaining = Math.max(0, state.reward_target - state.stamps);
  const rewardReady = state.stamps >= state.reward_target;
  const since = new Date(state.created_at);
  const memberSince = `${MONTHS[lang][since.getMonth()] || ""} ${since.getFullYear()}`;

  function openWallet() {
    setWalletBusy(true);
    window.location.href = `/api/wallet/${encodeURIComponent(token)}`;
  }

  const disabledStyle = {
    height: 48,
    borderRadius: 14,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    fontSize: 14,
    fontWeight: 600,
    opacity: 0.45,
  } as const;

  return (
    <main
      className="min-h-dvh flex flex-col items-center"
      style={{ background: "#F7F3ED", padding: "24px 20px 32px" }}
    >
      {offline && (
        <div
          role="status"
          className="fixed top-0 inset-x-0 z-50 bg-amber-100 text-amber-900 text-[13px] font-semibold text-center px-4 py-2"
        >
          {t.offline}
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-32px)] max-w-[380px] px-4 py-3 rounded-[16px] text-[14px] font-semibold text-center text-white"
          style={{
            background: toast.tone === "redeem" ? brand : "#1C1917",
            boxShadow: "0 8px 24px rgba(28,25,23,.18)",
          }}
        >
          {toast.text}
        </div>
      )}

      {celebrate && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 pointer-events-none overflow-hidden"
        >
          {BALLOONS.map((b, i) => (
            <span
              key={i}
              style={{
                position: "absolute",
                left: `${b.left}%`,
                top: 0,
                width: b.size,
                height: Math.round(b.size * 1.18),
                background: b.color,
                borderRadius: "50% 50% 50% 50% / 58% 58% 42% 42%",
                opacity: 0,
                animation: `balloon-fall ${b.duration}ms cubic-bezier(.35,.1,.6,1) ${b.delay}ms forwards`,
              }}
            >
              <span
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "100%",
                  width: 1,
                  height: 12,
                  background: "rgba(28,25,23,.28)",
                }}
              />
            </span>
          ))}
        </div>
      )}

      <div className="w-full" style={{ maxWidth: 420 }}>
        <section
          style={{
            background: `linear-gradient(165deg, ${brand} 0%, ${deep} 100%)`,
            color: on,
            borderRadius: 28,
            padding: 20,
            boxShadow:
              "0 10px 30px rgba(28,25,23,.16), inset 0 1px 0 rgba(255,255,255,.10)",
          }}
        >
          {/* Header */}
          <div className="flex items-center gap-2.5" style={{ height: 40 }}>
            <div
              className="flex items-center justify-center shrink-0 overflow-hidden"
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: hexWithAlpha(on, 0.16),
              }}
            >
              {state.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={state.logo_url}
                  alt={state.shop_name}
                  className="object-contain"
                  style={{ width: 24, height: 24 }}
                />
              ) : (
                <span style={{ fontSize: 18, fontWeight: 700, lineHeight: 1 }}>
                  {state.shop_name.trim().slice(0, 1)}
                </span>
              )}
            </div>
            <span
              className="truncate flex-1"
              style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.2 }}
            >
              {state.shop_name}
            </span>
            <button
              type="button"
              onClick={toggleLang}
              aria-label={t.switchLabel}
              className="inline-flex items-center justify-center shrink-0"
              style={{
                height: 32,
                padding: "0 10px",
                borderRadius: 999,
                border: `1px solid ${hexWithAlpha(on, 0.28)}`,
                color: on,
                background: "transparent",
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              {t.switchTo}
            </button>
          </div>

          {/* Greeting */}
          <div style={{ marginTop: 18 }}>
            <h1
              className="clamp-2"
              style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.3 }}
            >
              {t.welcome(state.member_name)}
            </h1>
            <p style={{ fontSize: 12.5, marginTop: 4, opacity: 0.72 }}>
              {t.memberSince(memberSince)}
            </p>
          </div>

          {/* Stamps */}
          <div style={{ marginTop: 22 }}>
            <StampGrid
              stamps={state.stamps}
              target={state.reward_target}
              brandColor={brand}
              size="card"
              textOn={on}
            />
          </div>

          {/* Progress or reward banner */}
          {rewardReady ? (
            <div style={{ marginTop: 20 }}>
              <div
                className="w-full flex items-center justify-center gap-2"
                style={{
                  height: 48,
                  borderRadius: 14,
                  background: "#FFFFFF",
                  color: brand,
                  fontSize: 15,
                  fontWeight: 700,
                }}
              >
                <GiftIcon size={18} color={brand} filled />
                {t.rewardReady}
              </div>
              <p style={{ marginTop: 6, fontSize: 12.5, opacity: 0.75 }}>
                {t.rewardHint}
              </p>
            </div>
          ) : (
            <div
              className="flex items-center justify-between gap-3"
              style={{ marginTop: 20 }}
            >
              <p style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.4 }}>
                {t.remaining(remaining, state.reward_label)}
              </p>
              <span
                dir="ltr"
                className="tabular-nums shrink-0 inline-flex items-center"
                style={{
                  height: 26,
                  padding: "0 10px",
                  borderRadius: 999,
                  background: hexWithAlpha(on, 0.14),
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              >
                {state.stamps} / {state.reward_target}
              </span>
            </div>
          )}

          {/* QR */}
          <div className="flex flex-col items-center" style={{ marginTop: 22 }}>
            <p style={{ fontSize: 12.5, fontWeight: 500, opacity: 0.72 }}>
              {t.showCode}
            </p>
            <div
              className={qrPulse ? "qr-pulse" : undefined}
              style={{
                marginTop: 8,
                width: 148,
                height: 148,
                borderRadius: 18,
                background: "#FFFFFF",
                padding: 12,
                boxShadow: "0 4px 14px rgba(28,25,23,.14)",
              }}
            >
              <div
                className="w-full h-full [&>svg]:w-full [&>svg]:h-full"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
            </div>
            {memberCode && (
              <p
                dir="ltr"
                className="tabular-nums"
                style={{
                  marginTop: 8,
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  color: "rgba(28,25,23,.55)",
                }}
              >
                {memberCode}
              </p>
            )}
          </div>

          {/* Footer: hours, then the shop's location */}
          {(shopAddress || shopHours) && (
            <div
              style={{
                marginTop: 16,
                borderTop: `1px solid ${hexWithAlpha(on, 0.14)}`,
                paddingTop: 12,
              }}
            >
              {shopAddress && (
                <div className="flex items-start gap-2">
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={on}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ marginTop: 2, opacity: 0.75, flexShrink: 0 }}
                    aria-hidden="true"
                  >
                    <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
                    <circle cx="12" cy="10" r="2.6" />
                  </svg>
                  <p style={{ fontSize: 12.5, fontWeight: 400, opacity: 0.8, flex: 1 }}>
                    {shopAddress}
                  </p>
                </div>
              )}
              {shopHours && (
                <p
                  style={{
                    fontSize: 12,
                    fontWeight: 400,
                    opacity: 0.7,
                    marginTop: shopAddress ? 6 : 0,
                  }}
                >
                  {shopHours}
                </p>
              )}
              {shopAddress && directionsUrl && (
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5"
                  style={{
                    marginTop: 10,
                    height: 36,
                    padding: "0 12px",
                    borderRadius: 12,
                    border: `1px solid ${hexWithAlpha(on, 0.28)}`,
                    color: on,
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  {t.directions}
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M7 17 17 7" />
                    <path d="M9 7h8v8" />
                  </svg>
                </a>
              )}
            </div>
          )}
        </section>

        {/* Wallet */}
        {walletEnabled ? (
          <div className="grid grid-cols-2 gap-2.5" style={{ marginTop: 16 }}>
            <div
              aria-disabled="true"
              style={{
                ...disabledStyle,
                background: "#1C1917",
                color: "#FFFFFF",
              }}
            >
              <AppleGlyph />
              Apple Wallet
            </div>
            <button
              type="button"
              onClick={openWallet}
              disabled={walletBusy}
              style={{
                height: 48,
                borderRadius: 14,
                background: "#FFFFFF",
                border: "1px solid #E7E5E4",
                color: "#1C1917",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              {walletBusy ? (
                <span
                  aria-hidden="true"
                  className="w-4 h-4 rounded-full border-2 border-[#1C1917]/20 border-t-[#1C1917] animate-spin"
                />
              ) : (
                <GoogleGlyph />
              )}
              Google Wallet
            </button>
          </div>
        ) : (
          <div
            className="grid grid-cols-2 gap-2.5"
            style={{ marginTop: 16 }}
            aria-disabled="true"
          >
            <div
              style={{ ...disabledStyle, background: "#1C1917", color: "#FFFFFF" }}
            >
              <AppleGlyph />
              Apple Wallet
            </div>
            <div
              style={{
                ...disabledStyle,
                background: "#FFFFFF",
                border: "1px solid #E7E5E4",
                color: "#1C1917",
              }}
            >
              <GoogleGlyph />
              Google Wallet
            </div>
          </div>
        )}
        <p
          style={{
            marginTop: 8,
            fontSize: 12.5,
            fontWeight: 500,
            color: "#78716C",
            textAlign: "center",
          }}
        >
          {t.walletOff}
        </p>

        {/* Home screen */}
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="w-full flex items-center justify-center gap-2"
          style={{ marginTop: 14, height: 44, fontSize: 13, fontWeight: 500, color: "#1C1917" }}
        >
          <ShareGlyph />
          {t.homeScreen}
        </button>

        <p
          style={{
            marginTop: 24,
            fontSize: 11,
            fontWeight: 500,
            color: "#78716C",
            textAlign: "center",
          }}
        >
          {t.footer}
        </p>
      </div>

      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center"
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="w-full bg-white"
            style={{
              maxWidth: 480,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 20,
              paddingBottom: "calc(16px + env(safe-area-inset-bottom))",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 style={{ fontSize: 17, fontWeight: 700, color: "#1C1917" }}>
                {t.sheetTitle}
              </h2>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label={t.close}
                className="flex items-center justify-center"
                style={{ width: 32, height: 32, color: "#78716C" }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <div className="space-y-3" style={{ marginTop: 14 }}>
              <div className="flex items-start gap-3">
                <span
                  className="flex items-center justify-center shrink-0"
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 999,
                    background: "#F7F3ED",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#1C1917",
                  }}
                >
                  {lang === "ar" ? "١" : "1"}
                </span>
                <p style={{ fontSize: 14, color: "#1C1917", lineHeight: 1.6 }}>
                  {t.sheetIos}
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span
                  className="flex items-center justify-center shrink-0"
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 999,
                    background: "#F7F3ED",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#1C1917",
                  }}
                >
                  {lang === "ar" ? "٢" : "2"}
                </span>
                <p style={{ fontSize: 14, color: "#1C1917", lineHeight: 1.6 }}>
                  {t.sheetAndroid}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
