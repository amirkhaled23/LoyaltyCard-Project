"use client";

import { useEffect, useRef, useState } from "react";
import {
  CustomerCard,
  formatMemberSince,
  type RewardTier,
} from "@/components/CustomerCard";
import { Celebration } from "@/components/Celebration";
import { SpinWheelModal } from "@/components/SpinWheelModal";
import { useLanguage } from "@/lib/i18n";
import {
  cleanWhatsappDigits,
  type ReviewShieldConfig,
  type ShopGrowthConfig,
  type SpinWheelConfig,
  type VipTierStatus,
} from "@/lib/shop-extras";
import {
  cardMessageState,
  toastLine,
  type CardMessageState,
} from "@/lib/card-messages";

interface CardState {
  build?: string | null;
  program?: string | null;
  points?: number | null;
  points_target?: number | null;
  gifts_taken?: number[] | null;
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
    walletError:
      "We couldn't open your wallet pass right now. Please try again in a moment — your browser card always works.",
    walletPhoneHint:
      "Open this link on your iPhone or Android phone to save it to Apple or Google Wallet.",
    addToGoogleWallet: "Add to Google Wallet",
    browserCard: "Your browser card always works, with or without the wallet",
    googleUnavailable: "Google Wallet isn't available for this shop yet",
    homeScreen: "Add the card to your home screen",
    sheetTitle: "Add the card to your home screen",
    sheetIos: "iPhone: tap Share, then “Add to Home Screen”.",
    sheetAndroid: "Android: tap the ⋮ menu, then “Add to Home Screen”.",
    footer: "Seal · Digital loyalty card",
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
    walletError:
      "مقدرناش نفتح كارت المحفظة دلوقتي. جرّب تاني بعد لحظة — كارتك في المتصفح شغال دايمًا.",
    walletPhoneHint:
      "افتح اللينك ده من موبايلك (آيفون أو أندرويد) عشان تضيفه في Apple أو Google Wallet.",
    addToGoogleWallet: "أضف إلى Google Wallet",
    browserCard: "كارتك في المتصفح شغال دايمًا، بالمحفظة أو من غيرها",
    googleUnavailable: "محفظة Google لسه مش متاحة للمحل ده",
    homeScreen: "ضيف الكارت على الشاشة الرئيسية",
    sheetTitle: "ضيف الكارت على شاشتك",
    sheetIos: "آيفون: دوس على زرار المشاركة، وبعدين «إضافة إلى الشاشة الرئيسية».",
    sheetAndroid:
      "أندرويد: دوس على النقط التلاتة، وبعدين «إضافة إلى الشاشة الرئيسية».",
    footer: "سيل · بطاقة ولاء رقمية",
    offline: "النت واقف — ده آخر شكل محفوظ من كارتك",
    redeemed: "اتاخدت المكافأة — بدأت كارت جديد",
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

/**
 * Which wallet this device can actually add a pass to: Apple on an iPhone or
 * iPad, Google on Android, and nothing anywhere else. Read from the platform
 * the browser reports plus the touch points, not the user-agent string alone,
 * because an iPad reports itself as a Mac and a desktop Chrome on Android is
 * not a phone.
 */
function detectWalletDevice(): "apple" | "google" | null {
  if (typeof navigator === "undefined") return null;
  const ua = (navigator.userAgent || "").toLowerCase();
  const data = (
    navigator as Navigator & { userAgentData?: { platform?: string } }
  ).userAgentData;
  const platform = (data?.platform || navigator.platform || "").toLowerCase();
  const touchPoints = navigator.maxTouchPoints ?? 0;
  // iPadOS says "Macintosh" and has a touch screen; a Mac does not.
  const isIpad = /macintosh|mac os x/.test(ua + " " + platform) && touchPoints > 1;
  if (/iphone|ipod/.test(ua) || /ios/.test(platform) || isIpad) return "apple";
  if (/android/.test(ua) || /android/.test(platform)) return "google";
  return null;
}

export function CardView({
  token,
  initialState,
  qrSvg,
  memberCode,
  shopAddress,
  shopHours,
  shopSlug,
  growth,
  reviewShield,
  spinWheel = null,
  spinAlreadyUsed = false,
  spinWonLabel = null,
  rewardTiers,
  stampShape,
  logoShape,
  wallet,
  walletNotice,
  build,
  program,
  points,
  pointsTarget,
  giftsTaken = [],
  vipStatus = null,
}: {
  token: string;
  program: "stamps" | "points";
  points: number;
  pointsTarget: number;
  /** Gifts along the way this member already took in the current cycle. */
  giftsTaken?: number[];
  vipStatus?: VipTierStatus | null;
  build: string | null;
  initialState: CardState;
  qrSvg: string;
  memberCode: string;
  shopAddress: string;
  shopHours: string;
  shopSlug?: string;
  growth?: ShopGrowthConfig;
  reviewShield?: ReviewShieldConfig;
  spinWheel?: SpinWheelConfig | null;
  spinAlreadyUsed?: boolean;
  spinWonLabel?: string | null;
  rewardTiers: RewardTier[];
  stampShape?: string;
  logoShape?: string;
  wallet: {
    configured: boolean;
    appleUrl: string | null;
    googleUrl: string | null;
    appleNativeEnabled?: boolean;
    googleNativeEnabled?: boolean;
  };
  /** Which wallet the pass could not be added to, when the last try failed. */
  walletNotice?: "apple" | "google" | "error" | null;
}) {
  const { lang, toggleLang } = useLanguage();
  const t = copy[lang];
  const langRef = useRef(lang);
  langRef.current = lang;
  const [state, setState] = useState<CardState>(initialState);
  // Points, program mode, and points target live in their own state so live
  // updates reflect shop mode switches without requiring a manual reload.
  const [livePoints, setLivePoints] = useState(points);
  const [liveProgram, setLiveProgram] = useState<"stamps" | "points">(program);
  const [livePointsTarget, setLivePointsTarget] = useState(pointsTarget);
  const programRef = useRef<"stamps" | "points">(program);
  const pointsTargetRef = useRef(pointsTarget);
  programRef.current = liveProgram;
  pointsTargetRef.current = livePointsTarget;
  // The gifts already handed over this cycle, kept fresh the same way.
  const [liveGifts, setLiveGifts] = useState<number[]>(giftsTaken);
  const [offline, setOffline] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "redeem" } | null>(
    null
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);
  // Smart Review Shield state
  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const [feedbackDone, setFeedbackDone] = useState<"google" | "private" | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  // Spin-to-Win state
  const [hasSpun, setHasSpun] = useState(spinAlreadyUsed);
  const [spinModalOpen, setSpinModalOpen] = useState(false);
  const [wonPerkLabel, setWonPerkLabel] = useState<string | null>(spinWonLabel);
  const sheetTriggerRef = useRef<HTMLButtonElement>(null);
  const sheetCloseRef = useRef<HTMLButtonElement>(null);
  const [qrPulse, setQrPulse] = useState(false);
  // Which wallet this device gets, and only that one. Read after mount so the
  // server render and the first paint agree.
  const [deviceWallet, setDeviceWallet] = useState<"apple" | "google" | null>(null);
  const [deviceChecked, setDeviceChecked] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [flourish, setFlourish] = useState(false);
  const celebrateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // What this card counts: points on a points card, stamps on a stamp card.
  // The banner, the balloons and the QR pulse all hang off this one number, so
  // a points card reacts the same way a stamp card does.
  const prevCount = useRef(
    program === "points" ? points : initialState.stamps
  );
  const failedFetches = useRef(0);

  useEffect(() => {
    document.title = lang === "ar" ? "كارتك — سيل" : "Your card — Seal";
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  useEffect(() => {
    setDeviceWallet(detectWalletDevice());
    setDeviceChecked(true);
  }, []);

  useEffect(() => {
    if (!sheetOpen) return;
    sheetCloseRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSheetOpen(false);
        sheetTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sheetOpen]);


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
  const banner = (state: CardMessageState, left: number, unit: "stamps" | "points") => {
    const text = toastLine(
      state,
      left,
      Math.random() * 1000,
      lastBanner.current,
      unit,
      langRef.current
    );
    lastBanner.current = text;
    return text;
  };


  // Opening a card that is already at goal: one short flourish per session.
  useEffect(() => {
    const counted = program === "points" ? points : initialState.stamps;
    const target = program === "points" ? pointsTarget : initialState.reward_target;
    if (counted < target) return;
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
  }, [initialState.stamps, initialState.reward_target, program, points, pointsTarget, token]);

  // Auto-open Spin-to-Win wheel once for brand-new members with 0 stamps/points.
  useEffect(() => {
    if (!spinWheel?.enabled || hasSpun) return;
    const counted = program === "points" ? points : initialState.stamps;
    if (counted > 0) return;
    const key = `seal_spin_prompted_${token}`;
    try {
      if (sessionStorage.getItem(key) === "1") return;
      sessionStorage.setItem(key, "1");
    } catch {
      // ignore storage failures
    }
    const timer = setTimeout(() => setSpinModalOpen(true), 650);
    return () => clearTimeout(timer);
  }, [spinWheel?.enabled, hasSpun, program, points, initialState.stamps, token]);

  async function submitReviewRating(rating: number, comment = "") {
    setFeedbackBusy(true);
    setFeedbackError(null);
    try {
      const res = await fetch(`/api/card/${encodeURIComponent(token)}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        action?: "google_review" | "private_saved";
        error?: string;
      };
      if (!res.ok) {
        setFeedbackError(
          data.error ||
            (lang === "ar"
              ? "حصلت مشكلة — جرّب تاني."
              : "Something went wrong — try again.")
        );
        return;
      }
      if (rating >= 4) {
        setFeedbackDone("google");
      } else {
        setFeedbackDone("private");
      }
    } catch {
      setFeedbackError(
        lang === "ar"
          ? "مشكلة في الاتصال — جرّب تاني."
          : "Network error — please try again."
      );
    } finally {
      setFeedbackBusy(false);
    }
  }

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
    let cleanupChannel: (() => void) | null = null;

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
          const nextProgram: "stamps" | "points" =
            next.program === "points" || next.program === "stamps"
              ? next.program
              : programRef.current;
          const nextPointsTarget =
            typeof next.points_target === "number" && next.points_target > 0
              ? next.points_target
              : pointsTargetRef.current;
          if (nextProgram !== programRef.current) {
            programRef.current = nextProgram;
            setLiveProgram(nextProgram);
          }
          if (nextPointsTarget !== pointsTargetRef.current) {
            pointsTargetRef.current = nextPointsTarget;
            setLivePointsTarget(nextPointsTarget);
          }
          if (typeof next.points === "number") setLivePoints(next.points);
          if (Array.isArray(next.gifts_taken)) setLiveGifts(next.gifts_taken);
          // A card can sit open on a phone for days. When the site is rebuilt,
          // the page reloads itself once and picks up the new bundle instead of
          // showing last deploy's words forever.
          if (build && next.build && next.build !== build) {
            window.location.reload();
            return;
          }
          const target =
            nextProgram === "points"
              ? nextPointsTarget
              : next.reward_target;
          const counted =
            nextProgram === "points"
              ? typeof next.points === "number"
                ? next.points
                : livePoints
              : next.stamps;
          const wasReady = prevCount.current >= target;
          if (counted > prevCount.current) {
            showToast(
              banner(
                cardMessageState(counted, target),
                Math.max(0, target - counted),
                nextProgram
              ),
              "ok",
              4000
            );
          } else if (counted < prevCount.current) {
            showToast(
              banner("used", 0, nextProgram),
              "redeem",
              2500
            );
            // Once per redemption: balloons over the card for ~2 seconds.
            setCelebrate(true);
            if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
            celebrateTimer.current = setTimeout(() => setCelebrate(false), 2200);
          }
          if (!wasReady && counted >= target) {
            setQrPulse(true);
            if (pulseTimer.current) clearTimeout(pulseTimer.current);
            pulseTimer.current = setTimeout(() => setQrPulse(false), 700);
          }
          prevCount.current = counted;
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

    // Defer loading the Supabase Realtime chunk until after first paint so it
    // never blocks LCP or TBT on a throttled phone.
    const rtTimer = setTimeout(() => {
      if (!active) return;
      void import("@/lib/supabase/client")
        .then(({ createClient }) => {
          if (!active) return;
          const supabase = createClient();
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
          cleanupChannel = () => {
            void supabase.removeChannel(channel);
          };
        })
        .catch(() => {
          // Polling still keeps the card live if Realtime fails to load.
        });
    }, 800);

    const poll = setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchLatest();
      }
    }, 5000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void fetchLatest();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      active = false;
      clearTimeout(rtTimer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisibility);
      cleanupChannel?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const brand = state.brand_color || "#A8532A";

  // One wallet, the one this device can use, through its own redirect: the card
  // does not look a pass up on open, so the link is resolved when the customer
  // actually asks for it. A wallet this shop's template does not have answers
  // with a line of text rather than a pass, which is what the notice is for.
  const walletHref = (platform: "apple" | "google") =>
    `/api/wallet/${encodeURIComponent(token)}?platform=${platform}`;
  const appleNativeHref = `/api/wallet/apple/${encodeURIComponent(token)}`;
  const googleNativeHref = `/api/wallet/google/${encodeURIComponent(token)}`;
  const walletActions: {
    key: "apple" | "google";
    href: string;
    label: string;
    sameTab?: boolean;
  }[] = [];
  if (deviceWallet === "apple") {
    if (wallet.appleNativeEnabled) {
      walletActions.push({
        key: "apple",
        href: appleNativeHref,
        label: "Apple Wallet",
        sameTab: true,
      });
    } else {
      const href = wallet.appleUrl || (wallet.configured ? walletHref("apple") : null);
      if (href) walletActions.push({ key: "apple", href, label: "Apple Wallet" });
    }
  } else if (deviceWallet === "google") {
    if (wallet.googleNativeEnabled) {
      walletActions.push({
        key: "google",
        href: googleNativeHref,
        label: t.addToGoogleWallet,
      });
    } else {
      const href = wallet.googleUrl || (wallet.configured ? walletHref("google") : null);
      if (href) walletActions.push({ key: "google", href, label: "Google Wallet" });
    }
  } else if (deviceChecked && wallet.googleNativeEnabled) {
    walletActions.push({
      key: "google",
      href: googleNativeHref,
      label: t.addToGoogleWallet,
    });
  }
  // One line under the row, at most: the reason a wallet is missing beats a
  // generic reassurance.
  const walletCaption =
    walletNotice === "google"
      ? t.googleMissing
      : walletNotice === "apple"
        ? t.appleMissing
        : walletNotice === "error"
          ? t.walletError
          : wallet.configured ||
              ((wallet.googleNativeEnabled || wallet.appleNativeEnabled) &&
                walletActions.length > 0)
            ? deviceChecked &&
              deviceWallet === null &&
              !wallet.googleNativeEnabled &&
              !wallet.appleNativeEnabled
              ? t.walletPhoneHint
              : t.browserCard
            : t.walletOff;

  return (
    <main
      // The card's own language decides its direction. The root layout sets the
      // document direction from the dashboard's language, and an English card
      // was rendering right to left because of it, which also put the wrong
      // wallet button first.
      dir={lang === "ar" ? "rtl" : "ltr"}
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
        <CustomerCard
          lang={lang}
          shopName={state.shop_name}
          logoUrl={state.logo_url}
          logoShape={logoShape}
          brandColor={state.brand_color}
          memberName={state.member_name}
          memberSince={formatMemberSince(state.created_at, lang)}
          stamps={state.stamps}
          program={liveProgram}
          points={livePoints}
          giftsTaken={liveGifts}
          rewardTarget={liveProgram === "points" ? livePointsTarget : state.reward_target}
          rewardLabel={state.reward_label}
          qrSvg={qrSvg}
          memberCode={memberCode}
          shopAddress={shopAddress}
          shopHours={shopHours}
          rewardTiers={rewardTiers}
          stampShape={stampShape}
          qrPulse={qrPulse}
          flourish={flourish}
          vipStatus={vipStatus}
          onToggleLang={toggleLang}
        />

        {/* Spin-to-Win Welcome Banner / Won Perk Badge */}
        {spinWheel?.enabled && !hasSpun && (
          <button
            type="button"
            onClick={() => setSpinModalOpen(true)}
            className="w-full mt-4 rounded-[16px] p-3.5 text-start flex items-center justify-between gap-3 cursor-pointer transition-transform active:scale-[0.99] shadow-sm"
            style={{
              background: "linear-gradient(135deg, #1C1917 0%, #3A251B 100%)",
              color: "#FFFFFF",
              border: "1px solid #5A3A28",
            }}
          >
            <div className="min-w-0 space-y-0.5">
              <p className="text-[14px] font-bold">
                {lang === "ar"
                  ? "🎡 عندك لفة حظ ترحيبية مجانية!"
                  : "🎡 You have a free welcome spin!"}
              </p>
              <p className="text-[12px] text-white/80">
                {lang === "ar"
                  ? "اضغط هنا لف العجلة واكسب هديتك فورًا"
                  : "Tap to spin the wheel & win a welcome bonus"}
              </p>
            </div>
            <span className="shrink-0 px-3 py-1.5 rounded-[10px] bg-[#A8532A] text-white text-[12.5px] font-bold">
              {lang === "ar" ? "لف الآن" : "Spin"}
            </span>
          </button>
        )}

        {wonPerkLabel && (
          <div className="mt-4 rounded-[14px] border border-[#1F7A4D]/30 bg-[#1F7A4D]/8 px-4 py-3 flex items-center gap-2.5 text-[13px] text-[#175B3A] font-semibold">
            <span aria-hidden="true">🎁</span>
            <span>
              {lang === "ar"
                ? `هدية عجلة الحظ: ${wonPerkLabel}`
                : `Welcome wheel gift: ${wonPerkLabel}`}
            </span>
          </div>
        )}

        {/* The card first, one wallet straight under it: the one this device
            can actually add a pass to. A device that can use neither gets the
            card alone, never a dead or greyed-out button. */}
        {walletActions.map((action) => (
          <a
            key={action.key}
            href={action.href}
            {...(action.sameTab ? {} : { target: "_blank", rel: "noopener noreferrer" })}
            style={{
              marginTop: 16,
              height: 52,
              width: "100%",
              borderRadius: 14,
              background: action.key === "apple" ? "#1C1917" : "#FFFFFF",
              border: action.key === "apple" ? "none" : "1px solid #E7E5E4",
              color: action.key === "apple" ? "#FFFFFF" : "#1C1917",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              fontSize: 16,
              fontWeight: 600,
            }}
          >
            {action.key === "apple" ? <AppleGlyph /> : <GoogleGlyph />}
            {action.label}
          </a>
        ))}
        {(walletActions.length > 0 || walletNotice || (deviceChecked && wallet.configured && deviceWallet === null)) && (
          <p
            role={walletNotice ? "alert" : undefined}
            style={{
              marginTop: 10,
              fontSize: 12.5,
              fontWeight: 500,
              color: walletNotice === "error" ? "#C0362C" : "#57534E",
              textAlign: "center",
            }}
          >
            {walletCaption}
          </p>
        )}

        {/* Home screen */}
        <button
          ref={sheetTriggerRef}
          type="button"
          onClick={() => setSheetOpen(true)}
          className="w-full flex items-center justify-center gap-2 cursor-pointer"
          style={{ marginTop: 14, minHeight: 44, fontSize: 13, fontWeight: 500, color: "#1C1917" }}
        >
          <ShareGlyph />
          {t.homeScreen}
        </button>

        {/* Save card link on WhatsApp (especially useful for Android users without Google Wallet) */}
        <a
          href={`https://wa.me/?text=${encodeURIComponent(
            lang === "ar"
              ? `كارت الولاء بتاعي في ${state.shop_name} 🎁:\n${
                  typeof window !== "undefined"
                    ? `${window.location.origin}/c/${token}`
                    : `https://seal-eg.vercel.app/c/${token}`
                }`
              : `My loyalty card at ${state.shop_name} 🎁:\n${
                  typeof window !== "undefined"
                    ? `${window.location.origin}/c/${token}`
                    : `https://seal-eg.vercel.app/c/${token}`
                }`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full mt-1.5 min-h-[44px] px-4 rounded-[12px] border border-[#1F7A4D]/30 bg-[#1F7A4D]/8 hover:bg-[#1F7A4D]/12 text-[#175B3A] text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <span aria-hidden="true">💬</span>
          {lang === "ar"
            ? "احفظ لينك كارتك على واتساب"
            : "Save your card link on WhatsApp"}
        </a>

        {/* Back-of-card: Google Maps Review, WhatsApp Referral, Shop Info */}
        {(() => {
          const activeCount = liveProgram === "points" ? livePoints : state.stamps;
          const activeTarget =
            liveProgram === "points" ? livePointsTarget : state.reward_target;
          const isRewardReady = activeCount >= activeTarget;
          const reviewUrl = growth?.googleReviewUrl || "";
          const shieldOn = reviewShield?.enabled !== false;
          const waDigits = cleanWhatsappDigits(growth?.shopPhone || "");
          const instaUrl = growth?.instagramUrl || "";
          const referralOn = Boolean(growth?.referralEnabled && shopSlug);
          const inviteUrl = referralOn
            ? `${typeof window !== "undefined" ? window.location.origin : "https://seal-eg.vercel.app"}/j/${shopSlug}?ref=${encodeURIComponent(token)}`
            : "";
          const inviteText =
            lang === "ar"
              ? `سجّل في كارت ولاء ${state.shop_name} وخد مكافآت مع كل زيارة! ${inviteUrl}`
              : `Join ${state.shop_name}'s loyalty card and earn rewards on every visit! ${inviteUrl}`;
          const waShareUrl = referralOn
            ? `https://wa.me/?text=${encodeURIComponent(inviteText)}`
            : "";
          const bonusUnit =
            liveProgram === "points"
              ? lang === "ar"
                ? "نقطة"
                : "pts"
              : lang === "ar"
                ? (growth?.referralBonus || 1) === 1
                  ? "ختم"
                  : "أختام"
                : (growth?.referralBonus || 1) === 1
                  ? "stamp"
                  : "stamps";
          const hasAnyInfo = Boolean(shopAddress || shopHours || waDigits || instaUrl);

          if (!reviewUrl && !referralOn && !hasAnyInfo) return null;

          return (
            <div className="space-y-3" style={{ marginTop: 18 }}>
              {reviewUrl && shieldOn ? (
                <div
                  className="rounded-[16px] p-4 space-y-3"
                  style={{
                    background: isRewardReady ? "#FFF6EE" : "#FFFFFF",
                    border: isRewardReady
                      ? "1.5px solid #A8532A"
                      : "1px solid #EAE4DC",
                  }}
                >
                  <div className="space-y-0.5 text-center">
                    <p
                      className="text-[14.5px] font-bold"
                      style={{ color: isRewardReady ? "#934621" : "#1C1917" }}
                    >
                      {lang === "ar"
                        ? "تجربتك النهارده كام من 5؟ ⭐"
                        : "How was your visit today? ⭐"}
                    </p>
                    <p className="text-[12px] text-[#57534E]">
                      {lang === "ar"
                        ? "رأيك بيهمنا جدًا وبيخلّينا نقدم أحسن خدمة"
                        : "Your feedback helps us make every visit better"}
                    </p>
                  </div>

                  {feedbackDone === "google" ? (
                    <div className="rounded-[12px] bg-[#1F7A4D]/10 border border-[#1F7A4D]/25 p-3 text-center space-y-2.5">
                      <p className="text-[13px] font-semibold text-[#175B3A]">
                        {lang === "ar"
                          ? "فرحتونا جدًا! ❤️ سيب لنا تقييمك على جوجل في ثانية"
                          : "So glad you loved it! ❤️ Share your rating on Google"}
                      </p>
                      <a
                        href={reviewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center w-full min-h-[44px] px-4 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[13.5px] font-bold transition-colors"
                      >
                        {lang === "ar"
                          ? "قيّمنا على خرائط جوجل ⭐"
                          : "Rate us on Google Maps ⭐"}
                      </a>
                    </div>
                  ) : feedbackDone === "private" ? (
                    <div className="rounded-[12px] bg-[#FBF8F4] border border-[#EAE4DC] p-3 text-center">
                      <p className="text-[13px] font-semibold text-[#1C1917]">
                        {lang === "ar"
                          ? "رسالتك وصلت لصاحب المحل في سريّة — شكرًا إنك ساعدتنا نتحسّن ❤️"
                          : "Sent privately to the shop owner — thank you for helping us improve ❤️"}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-center gap-1.5" dir="ltr">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const active = selectedRating >= star;
                          return (
                            <button
                              key={star}
                              type="button"
                              disabled={feedbackBusy}
                              aria-label={`${star} / 5`}
                              onClick={() => {
                                setSelectedRating(star);
                                setFeedbackError(null);
                                if (star >= 4) {
                                  void submitReviewRating(star, "");
                                }
                              }}
                              className="w-11 h-11 rounded-[12px] flex items-center justify-center text-[24px] transition-transform active:scale-90 cursor-pointer hover:bg-[#FBF8F4] disabled:opacity-60"
                              style={{
                                color: active ? "#E09B1F" : "#D6CEC3",
                              }}
                            >
                              ★
                            </button>
                          );
                        })}
                      </div>

                      {selectedRating > 0 && selectedRating <= 3 && (
                        <div className="space-y-2.5 pt-1">
                          <p className="text-[12.5px] font-medium text-[#1C1917] text-center">
                            {lang === "ar"
                              ? "آسفين لو في حاجة ضايقتك — احكيلنا في سريّة وصاحب المحل هيحلها فورًا"
                              : "Sorry anything fell short — tell us privately and the owner will follow up"}
                          </p>
                          <textarea
                            rows={3}
                            maxLength={500}
                            value={feedbackComment}
                            onChange={(e) => setFeedbackComment(e.target.value)}
                            placeholder={
                              lang === "ar"
                                ? "اكتب ملاحظتك أو المشكلة اللي حصلت…"
                                : "Share what could be better…"
                            }
                            className="w-full px-3.5 py-2.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13.5px] leading-relaxed resize-y"
                          />
                          <button
                            type="button"
                            disabled={feedbackBusy}
                            onClick={() =>
                              void submitReviewRating(selectedRating, feedbackComment)
                            }
                            className="w-full min-h-[44px] rounded-[12px] bg-[#1C1917] text-white text-[13.5px] font-semibold cursor-pointer disabled:opacity-60"
                          >
                            {feedbackBusy
                              ? lang === "ar"
                                ? "جاري الإرسال…"
                                : "Sending…"
                              : lang === "ar"
                                ? "إرسال لصاحب المحل في سريّة"
                                : "Send privately to owner"}
                          </button>
                        </div>
                      )}

                      {feedbackError && (
                        <p className="text-[12.5px] font-medium text-[#C0362C] text-center">
                          {feedbackError}
                        </p>
                      )}
                    </>
                  )}
                </div>
              ) : reviewUrl ? (
                <a
                  href={reviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-[16px] p-4 transition-colors"
                  style={{
                    background: isRewardReady ? "#FFF6EE" : "#FFFFFF",
                    border: isRewardReady
                      ? "1.5px solid #A8532A"
                      : "1px solid #EAE4DC",
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <p
                        className="text-[14px] font-bold"
                        style={{ color: isRewardReady ? "#934621" : "#1C1917" }}
                      >
                        {isRewardReady
                          ? lang === "ar"
                            ? "عجبتك هديتك؟ قيّمنا على خرائط جوجل ⭐"
                            : "Loved your reward? Rate us on Google ⭐"
                          : lang === "ar"
                            ? "قيّمنا على خرائط جوجل ⭐"
                            : "Review us on Google Maps ⭐"}
                      </p>
                      <p className="text-[12px] text-[#57534E]">
                        {lang === "ar"
                          ? "رأيك بيفرق معانا كتير في ثانية واحدة"
                          : "Takes 10 seconds and helps our shop grow"}
                      </p>
                    </div>
                    <span className="shrink-0 inline-flex items-center justify-center min-h-[36px] px-3 rounded-[10px] bg-[#A8532A] text-white text-[12.5px] font-semibold">
                      {lang === "ar" ? "تقييم" : "Rate"}
                    </span>
                  </div>
                </a>
              ) : null}

              {referralOn && (
                <div className="bg-white rounded-[16px] border border-[#EAE4DC] p-4 space-y-3">
                  <div className="space-y-0.5">
                    <p className="text-[14px] font-bold text-[#1C1917]">
                      {lang === "ar"
                        ? "ادعو صاحبك على واتساب"
                        : "Invite a friend on WhatsApp"}
                    </p>
                    <p className="text-[12px] text-[#57534E]">
                      {lang === "ar"
                        ? `أول ما صاحبك يسجل من اللينك بتاعك، هتاخد +${growth?.referralBonus || 1} ${bonusUnit} هدية!`
                        : `Get +${growth?.referralBonus || 1} ${bonusUnit} automatically when your friend joins!`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <a
                      href={waShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center min-h-[44px] px-4 rounded-[12px] bg-[#1F7A4D] hover:bg-[#19653F] text-white text-[13.5px] font-semibold transition-colors"
                    >
                      {lang === "ar" ? "ابعت على واتساب" : "Share on WhatsApp"}
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof navigator !== "undefined" && navigator.clipboard) {
                          void navigator.clipboard.writeText(inviteUrl).then(() => {
                            setInviteCopied(true);
                            setTimeout(() => setInviteCopied(false), 2000);
                          });
                        }
                      }}
                      className="inline-flex items-center justify-center min-h-[44px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[#1C1917] text-[13px] font-semibold cursor-pointer shrink-0"
                    >
                      {inviteCopied
                        ? lang === "ar"
                          ? "اتنسخ"
                          : "Copied"
                        : lang === "ar"
                          ? "نسخ"
                          : "Copy"}
                    </button>
                  </div>
                </div>
              )}

              {hasAnyInfo && (
                <div className="bg-white rounded-[16px] border border-[#EAE4DC] p-4 space-y-2.5 text-[13px]">
                  {shopAddress && (
                    <div className="flex items-start gap-2 text-[#1C1917]">
                      <span className="text-[#57534E] font-medium shrink-0">
                        {lang === "ar" ? "العنوان:" : "Address:"}
                      </span>
                      <span dir="auto">{shopAddress}</span>
                    </div>
                  )}
                  {shopHours && (
                    <div className="flex items-start gap-2 text-[#1C1917]">
                      <span className="text-[#57534E] font-medium shrink-0">
                        {lang === "ar" ? "المواعيد:" : "Hours:"}
                      </span>
                      <span dir="auto">{shopHours}</span>
                    </div>
                  )}
                  {(waDigits || instaUrl) && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {waDigits && (
                        <a
                          href={`https://wa.me/${waDigits}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center min-h-[44px] px-3.5 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[#1C1917] font-semibold text-[12.5px]"
                        >
                          {lang === "ar" ? "واتساب المحل" : "WhatsApp shop"}
                        </a>
                      )}
                      {instaUrl && (
                        <a
                          href={instaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center min-h-[44px] px-3.5 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[#1C1917] font-semibold text-[12.5px]"
                        >
                          {lang === "ar" ? "إنستجرام / الموقع" : "Instagram / Web"}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        <p
          style={{
            marginTop: 24,
            fontSize: 11.5,
            fontWeight: 500,
            color: "#57534E",
            textAlign: "center",
          }}
        >
          {t.footer}
        </p>
      </div>

      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center"
          onClick={() => {
            setSheetOpen(false);
            sheetTriggerRef.current?.focus();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="home-sheet-title"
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
              <h2 id="home-sheet-title" style={{ fontSize: 17, fontWeight: 700, color: "#1C1917" }}>
                {t.sheetTitle}
              </h2>
              <button
                ref={sheetCloseRef}
                type="button"
                onClick={() => {
                  setSheetOpen(false);
                  sheetTriggerRef.current?.focus();
                }}
                aria-label={t.close}
                className="flex items-center justify-center rounded-full cursor-pointer"
                style={{ width: 44, height: 44, color: "#57534E" }}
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
      {spinWheel?.enabled && (
        <SpinWheelModal
          open={spinModalOpen}
          onClose={() => setSpinModalOpen(false)}
          token={token}
          shopName={state.shop_name}
          slices={spinWheel.slices}
          lang={lang}
          onResult={(result) => {
            setHasSpun(true);
            if (result.slice.type === "bonus" && result.appliedDelta > 0) {
              if (liveProgram === "points") {
                setLivePoints(result.points);
                prevCount.current = result.points;
              } else {
                setState((prev) => ({ ...prev, stamps: result.stamps }));
                prevCount.current = result.stamps;
              }
              setCelebrate(true);
              if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
              celebrateTimer.current = setTimeout(() => setCelebrate(false), 2400);
            } else if (result.slice.type === "perk") {
              setWonPerkLabel(result.slice.label);
              setCelebrate(true);
              if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
              celebrateTimer.current = setTimeout(() => setCelebrate(false), 2400);
            }
          }}
        />
      )}
    </main>
  );
}
