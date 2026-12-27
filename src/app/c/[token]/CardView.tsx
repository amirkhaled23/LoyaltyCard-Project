"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  CustomerCard,
  formatMemberSince,
  type RewardTier,
} from "@/components/CustomerCard";
import { Celebration } from "@/components/Celebration";
import { useLanguage, type Language } from "@/lib/i18n";
import {
  cardLine,
  cardMessageState,
  toastLine,
  type CardMessageState,
} from "@/lib/card-messages";

interface CardState {
  build?: string | null;
  program?: string | null;
  points?: number | null;
  shop_name: string;
  brand_color: string;
  logo_url: string | null;
  member_name: string;
  stamps: number;
  reward_target: number;
  reward_label: string;
  created_at: string;
}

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
    googleMissing:
      "This shop's card isn't on Google Wallet yet. Your browser card works everywhere.",
    appleMissing:
      "This shop's card isn't on Apple Wallet yet. Your browser card works everywhere.",
    browserCard: "Your browser card always works, with or without the wallet",
    googleUnavailable: "Google Wallet isn't available for this shop yet",
    homeScreen: "Add the card to your home screen",
    sheetTitle: "Add the card to your home screen",
    sheetIos: "iPhone: tap Share, then “Add to Home Screen”.",
    sheetAndroid: "Android: tap the ⋮ menu, then “Add to Home screen”.",
    footer: "Stamp · Digital loyalty card",
    offline: "You're offline — this is the last saved version of your card",
    redeemed: "Reward redeemed — a new card has started",
    close: "Close",
    switchTo: "عربي",
    switchLabel: "Switch to Arabic",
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
    googleMissing:
      "كارت المحل ده لسه مش على Google Wallet. كارتك في المتصفح شغال في أي مكان.",
    appleMissing:
      "كارت المحل ده لسه مش على Apple Wallet. كارتك في المتصفح شغال في أي مكان.",
    browserCard: "كارتك في المتصفح شغال دايمًا، بالمحفظة أو من غيرها",
    googleUnavailable: "محفظة Google لسه مش متاحة للمحل ده",
    homeScreen: "ضيف الكارت على الشاشة الرئيسية",
    sheetTitle: "ضيف الكارت على شاشتك",
    sheetIos: "آيفون: دوس على زرار المشاركة، وبعدين «إضافة إلى الشاشة الرئيسية».",
    sheetAndroid:
      "أندرويد: دوس على النقط التلاتة، وبعدين «إضافة إلى الشاشة الرئيسية».",
    footer: "ستامب · بطاقة ولاء رقمية",
    offline: "النت واقف — ده آخر شكل محفوظ من كارتك",
    redeemed: "Reward redeemed — a new card has started",
    close: "إغلاق",
    switchTo: "EN",
    switchLabel: "Switch to English",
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

/** Metres between two points on the earth, good enough for a shop radius. */
function metresBetween(
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function CardView({
  token,
  initialState,
  qrSvg,
  memberCode,
  shopAddress,
  shopHours,
  rewardTiers,
  stampValueEgp,
  wallet,
  walletNotice,
  build,
  shopLat,
  shopLng,
  shopRadius,
  program,
  points,
  pointsTarget,
}: {
  token: string;
  shopLat: number | null;
  shopLng: number | null;
  shopRadius: number;
  program: "stamps" | "points";
  points: number;
  pointsTarget: number;
  build: string | null;
  initialState: CardState;
  qrSvg: string;
  memberCode: string;
  shopAddress: string;
  shopHours: string;
  rewardTiers: RewardTier[];
  stampValueEgp: number | null;
  wallet: { configured: boolean; appleUrl: string | null; googleUrl: string | null };
  /** Which wallet the pass could not be added to, when the last try failed. */
  walletNotice?: "apple" | "google" | null;
}) {
  const { lang, toggleLang } = useLanguage();
  const t = copy[lang];
  const langRef = useRef(lang);
  langRef.current = lang;
  const [state, setState] = useState<CardState>(initialState);
  // Points live in their own state: the card API keeps them fresh the same way
  // it keeps stamps fresh.
  const [livePoints, setLivePoints] = useState(points);
  const [offline, setOffline] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "redeem" } | null>(
    null
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  const [qrPulse, setQrPulse] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [flourish, setFlourish] = useState(false);
  const celebrateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  // The banner the customer sees right after being stamped is the one place
  // with Egyptian Arabic: a different line each time, in the shop's voice, and
  // never the same one twice in a row on this visit. Errors and the offline
  // notice stay plain and in the card's own language.
  const lastBanner = useRef<string | null>(null);
  const banner = (state: CardMessageState, left: number) => {
    const text = toastLine(state, left, Math.random() * 1000, lastBanner.current);
    lastBanner.current = text;
    return text;
  };

  // The web card's half of the location feature: if the shop set a spot and the
  // member is standing in it, the card says so. It never asks for location on
  // its own - only after the member taps the strip once.
  const [nearShop, setNearShop] = useState(false);
  const [askNear, setAskNear] = useState(false);
  const hasShopSpot = shopLat !== null && shopLng !== null;

  const checkNear = () => {
    if (!hasShopSpot || typeof navigator === "undefined" || !navigator.geolocation) {
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const metres = metresBetween(
          pos.coords.latitude,
          pos.coords.longitude,
          shopLat as number,
          shopLng as number
        );
        setNearShop(metres <= shopRadius);
        setAskNear(false);
      },
      () => setAskNear(false),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  useEffect(() => {
    if (!hasShopSpot || typeof navigator === "undefined") return;
    if (!("geolocation" in navigator)) return;
    let cancelled = false;
    const perms = navigator.permissions;
    if (perms?.query) {
      perms
        .query({ name: "geolocation" as PermissionName })
        .then((status) => {
          if (cancelled) return;
          if (status.state === "granted") checkNear();
          else if (status.state === "prompt") setAskNear(true);
        })
        .catch(() => {
          if (!cancelled) setAskNear(true);
        });
    } else {
      setAskNear(true);
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasShopSpot, shopLat, shopLng, shopRadius]);

  // Opening a card that is already at goal: one short flourish per session.
  useEffect(() => {
    if (initialState.stamps < initialState.reward_target) return;
    const key = `stamp_ready_seen_${token}`;
    let seen = false;
    try {
      seen = sessionStorage.getItem(key) === "1";
    } catch {
      seen = false;
    }
    if (seen) return;
    try {
      sessionStorage.setItem(key, "1");
    } catch {
      // storage blocked: the flourish simply runs once per open
    }
    setFlourish(true);
    const id = setTimeout(() => setFlourish(false), 1700);
    return () => clearTimeout(id);
  }, [initialState.stamps, initialState.reward_target, token]);

  // The service worker keeps the last known card so it still opens offline.
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
          .register("/sw.js", { updateViaCache: "none" })
          .then((reg) => reg.update())
          .catch(() => {});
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
          if (typeof next.points === "number") setLivePoints(next.points);
          // A card can sit open on a phone for days. When the site is rebuilt,
          // the page reloads itself once and picks up the new bundle instead of
          // showing last deploy's words forever.
          if (build && next.build && next.build !== build) {
            window.location.reload();
            return;
          }
          const wasReady = prevStamps.current >= state.reward_target;
          if (next.stamps > prevStamps.current) {
            showToast(
              banner(
                cardMessageState(next.stamps, next.reward_target),
                Math.max(0, next.reward_target - next.stamps)
              ),
              "ok",
              4000
            );
          } else if (next.stamps < prevStamps.current) {
            showToast(
              banner("used", 0),
              "redeem",
              2500
            );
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

      <Celebration active={celebrate} />

      <div className="w-full" style={{ maxWidth: 420 }}>
        {hasShopSpot && (nearShop || askNear) && (
          <div
            className="mb-2.5 rounded-[14px] px-3.5 py-2.5 text-[13px] font-semibold flex items-center gap-2"
            style={{ background: "#F1EAE1", color: "#1C1917" }}
          >
            <span aria-hidden="true">📍</span>
            {nearShop ? (
              <span>
                You are near {state.shop_name} ·{" "}
                {cardLine(
                  cardMessageState(state.stamps, state.reward_target),
                  Math.max(0, state.reward_target - state.stamps)
                )}
              </span>
            ) : (
              <button
                type="button"
                onClick={checkNear}
                className="underline underline-offset-2 text-left"
              >
                Tap to see if you are near the shop
              </button>
            )}
          </div>
        )}
        <CustomerCard
          lang={lang}
          shopName={state.shop_name}
          logoUrl={state.logo_url}
          brandColor={state.brand_color}
          memberName={state.member_name}
          memberSince={formatMemberSince(state.created_at, lang)}
          stamps={state.stamps}
          program={program}
          points={livePoints}
          rewardTarget={program === "points" ? pointsTarget : state.reward_target}
          rewardLabel={state.reward_label}
          qrSvg={qrSvg}
          memberCode={memberCode}
          shopAddress={shopAddress}
          shopHours={shopHours}
          rewardTiers={rewardTiers}
          stampValueEgp={stampValueEgp}
          qrPulse={qrPulse}
          flourish={flourish}
          onToggleLang={toggleLang}
        />

        {/* Wallet: active when Passlet gives a hosted link (or can create one) */}
        <div className="grid grid-cols-2 gap-2.5" style={{ marginTop: 16 }}>
          {wallet.appleUrl || wallet.configured ? (
            <a
              href={wallet.appleUrl || `/api/wallet/${encodeURIComponent(token)}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                height: 48,
                borderRadius: 14,
                background: "#1C1917",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              <AppleGlyph />
              Apple Wallet
            </a>
          ) : (
            <div
              aria-disabled="true"
              style={{
                height: 48,
                borderRadius: 14,
                background: "#1C1917",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                fontSize: 14,
                fontWeight: 600,
                opacity: 0.45,
              }}
            >
              <AppleGlyph />
              Apple Wallet
            </div>
          )}

          {wallet.googleUrl ? (
            <a
              href={wallet.googleUrl}
              target="_blank"
              rel="noopener noreferrer"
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
              <GoogleGlyph />
              Google Wallet
            </a>
          ) : (
            <div
              aria-disabled="true"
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
                opacity: 0.45,
              }}
            >
              <GoogleGlyph />
              Google Wallet
            </div>
          )}
        </div>
        <p
          style={{
            marginTop: 8,
            fontSize: 12.5,
            fontWeight: 500,
            color: "#78716C",
            textAlign: "center",
          }}
        >
          {wallet.configured ? t.browserCard : t.walletOff}
        </p>
        {walletNotice && (
          <p
            style={{
              marginTop: 8,
              fontSize: 12.5,
              fontWeight: 500,
              color: "#8A4522",
              textAlign: "center",
              background: "#FBF1EA",
              border: "1px solid #F0DCCD",
              borderRadius: 12,
              padding: "8px 10px",
            }}
          >
            {walletNotice === "google" ? t.googleMissing : t.appleMissing}
          </p>
        )}
        {wallet.configured && !wallet.googleUrl && !walletNotice && (
          <p
            style={{
              marginTop: 4,
              fontSize: 11.5,
              fontWeight: 500,
              color: "#A8A29E",
              textAlign: "center",
            }}
          >
            {t.googleUnavailable}
          </p>
        )}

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
