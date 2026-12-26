"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isLightColor, hexWithAlpha } from "@/lib/color";
import { StampGrid } from "@/components/StampGrid";
import { LanguageToggle, useLanguage } from "@/lib/i18n";

interface CardState {
  shop_name: string;
  brand_color: string;
  logo_url: string | null;
  member_name: string;
  stamps: number;
  reward_target: number;
  reward_label: string;
  created_at: string;
  has_apple_pass?: boolean;
}

const STAMP_MESSAGES = [
  "منورنا النهاردة! زاد لك ستامب جديد ✨",
  "أحلى قهوة ليك! كمل طريقك للمكافأة ☕",
  "ستامب جديد اتضاف! نورت الكافيه 🌟",
  "كل زيارة بتقربك من هديتك! 💛",
];

function getStampNotification(stamps: number, target: number): string {
  if (stamps >= target) {
    return "مبروك! مكافأتك جاهزة دلوقتي 🎉";
  }
  if (target - stamps === 1) {
    return "هانت! فاضل ستامب واحد بس على هديتك ☕";
  }
  return STAMP_MESSAGES[stamps % STAMP_MESSAGES.length];
}

export function CardView({
  token,
  initialState,
  qrSvg,
  walletStatus,
}: {
  token: string;
  initialState: CardState;
  qrSvg: string;
  walletStatus?: string;
}) {
  const { lang } = useLanguage();
  const [state, setState] = useState<CardState>(initialState);
  const [banner, setBanner] = useState<string | null>(null);
  const [device, setDevice] = useState<"ios" | "android" | "desktop">("ios");
  const [inAppBrowser, setInAppBrowser] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [walletState, setWalletState] = useState<
    "idle" | "preparing" | "added" | "failed"
  >("idle");
  const [offline, setOffline] = useState(false);
  const prevStampsRef = useRef(initialState.stamps);

  useEffect(() => {
    const ua = navigator.userAgent || "";
    const isInApp = /WhatsApp|Instagram|FBAN|FBAV/i.test(ua);
    setInAppBrowser(isInApp);
    if (/iPhone|iPad|iPod/i.test(ua)) {
      setDevice("ios");
    } else if (/Android/i.test(ua)) {
      setDevice("android");
    } else {
      setDevice("desktop");
    }
  }, []);

  // Service worker keeps the last known card so it still opens offline.
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  // Four honest wallet states: not added, preparing, added, failed.
  useEffect(() => {
    if (walletStatus === "error") {
      setWalletState("failed");
      return;
    }
    if (walletStatus === "pending") {
      setWalletState("preparing");
      return;
    }
    let addedOnThisDevice = false;
    try {
      addedOnThisDevice =
        localStorage.getItem(`stamp_wallet_added_${token}`) === "1";
    } catch {
      addedOnThisDevice = false;
    }
    setWalletState(
      addedOnThisDevice && initialState.has_apple_pass ? "added" : "idle"
    );
  }, [walletStatus, token, initialState.has_apple_pass]);

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    const fetchLatest = async () => {
      try {
        const res = await fetch(`/api/card/${encodeURIComponent(token)}`, {
          cache: "no-store",
        });
        if (res.ok && active) {
          const next = (await res.json()) as CardState;
          if (next.stamps > prevStampsRef.current) {
            setBanner(getStampNotification(next.stamps, next.reward_target));
            setTimeout(() => {
              if (active) setBanner(null);
            }, 4000);
          }
          prevStampsRef.current = next.stamps;
          setState(next);
          setOffline(false);
        }
      } catch {
        // Transient network errors: show the offline banner instead of failing.
        if (active) setOffline(true);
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
  }, [token]);

  const brand = state.brand_color || "#A8532A";
  const lightBg = isLightColor(brand);
  const textColor = lightBg ? "text-[#1C1917]" : "text-white";
  const rewardReady = state.stamps >= state.reward_target;
  const remaining = Math.max(0, state.reward_target - state.stamps);

  const memberSince = new Intl.DateTimeFormat("ar-EG", {
    month: "long",
    year: "numeric",
  }).format(new Date(state.created_at));

  function openWallet() {
    setWalletState("preparing");
    try {
      localStorage.setItem(`stamp_wallet_added_${token}`, "1");
    } catch {
      // Storage blocked: the button just stays in its idle state next time.
    }
    window.setTimeout(() => {
      window.location.href = `/api/wallet/${encodeURIComponent(token)}`;
    }, 250);
  }

  const walletLabel =
    device === "android"
      ? lang === "ar"
        ? "أضف الكارت لمحفظة Google"
        : "Add to Google Wallet"
      : lang === "ar"
      ? "أضف الكارت لمحفظة Apple"
      : "Add to Apple Wallet";

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center p-5 md:p-8 bg-[#FBF8F4]">
      {offline && (
        <div
          role="status"
          className="fixed top-0 inset-x-0 z-50 bg-amber-100 text-amber-900 text-[13px] font-semibold text-center px-4 py-2"
        >
          {lang === "ar"
            ? "النت واقف — ده آخر شكل محفوظ من كارتك"
            : "You are offline — this is the last saved version of your card"}
        </div>
      )}
      {banner && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-32px)] max-w-[380px] px-4 py-3 rounded-[16px] bg-[#1C1917] text-white text-[14px] font-semibold text-center shadow-[0_1px_2px_rgba(28,25,23,.06),0_8px_24px_rgba(28,25,23,.06)] animate-stamp-pop"
        >
          {banner}
        </div>
      )}
      <div className="w-full max-w-[400px]">
        <section
          className={`rounded-[20px] p-6 shadow-[0_1px_2px_rgba(28,25,23,.06),0_8px_24px_rgba(28,25,23,.06)] transition-all duration-150 ease-out ${textColor} ${
            rewardReady ? "ring-2 ring-[#B08A3E]" : ""
          }`}
          style={{
            background: `linear-gradient(180deg, ${brand} 0%, ${hexWithAlpha(
              brand,
              0.92
            )} 100%)`,
          }}
        >
          {/* Shop row */}
          <div className="flex items-center justify-between gap-2.5 mb-5">
            <div className="flex items-center gap-2.5">
            {state.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={state.logo_url}
                alt={state.shop_name}
                className="w-7 h-7 rounded-full object-cover bg-white/20"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-[13px] font-bold">
                {state.shop_name.slice(0, 1)}
              </div>
            )}
            <span className="text-[15px] font-medium">{state.shop_name}</span>
            </div>
            <LanguageToggle />
          </div>

          {/* Customer name */}
          <div className="mb-6">
            <h1 className="font-display text-[22px] font-semibold leading-tight">
              {lang === "ar"
                ? `أهلاً يا ${state.member_name}`
                : `Welcome, ${state.member_name}`}
            </h1>
            <p className="text-[12px] opacity-70 mt-0.5">
              {lang === "ar"
                ? `عضو من ${memberSince}`
                : `Member since ${memberSince}`}
            </p>
          </div>

          {/* Stamp grid */}
          <div className="my-6">
            <StampGrid
              stamps={state.stamps}
              target={state.reward_target}
              brandColor={brand}
              size="card"
              lightBg={lightBg}
            />
          </div>

          {/* Count & reward status */}
          <div className="mb-6">
            <p
              dir={lang === "ar" ? "rtl" : "ltr"}
              className="font-display text-[18px] font-semibold tabular-nums"
            >
              {lang === "ar"
                ? `${state.stamps} من ${state.reward_target}`
                : `${state.stamps} / ${state.reward_target}`}
            </p>
            {rewardReady ? (
              <div className="mt-1">
                <p className="text-[16px] font-semibold">
                  {lang === "ar"
                    ? "مبروك! مكافأتك جاهزة"
                    : "Congrats! Your reward is ready"}
                </p>
                <p className="text-[14px] opacity-85">
                  {lang === "ar"
                    ? "قول للموظف يستخدمها."
                    : "Show this to staff to redeem."}
                </p>
              </div>
            ) : (
              <p className="text-[14px] opacity-80 mt-0.5">
                {lang === "ar"
                  ? `باقي ${remaining} على ${state.reward_label}`
                  : `${remaining} more for ${state.reward_label}`}
              </p>
            )}
          </div>

          {/* QR code bottom-left */}
          <div className="flex items-end justify-end gap-3">
            <span className="text-[12px] opacity-85 pb-1">
              {lang === "ar" ? "ورّي الكود للموظف" : "Show QR to staff"}
            </span>
            <div
              className={`bg-white p-2 rounded-[12px] w-[112px] h-[112px] flex items-center justify-center shrink-0 ${
                rewardReady ? "border-2 border-[#B08A3E]" : ""
              }`}
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
          </div>
        </section>

        <div className="mt-4 space-y-2">
          {inAppBrowser ? (
            <div className="p-4 rounded-[16px] bg-white border border-[#EAE4DC] space-y-3 text-center">
              <p className="text-[14px] font-semibold text-[#1C1917]">
                {lang === "ar"
                  ? "افتح الكارت في Safari عشان تضيفه للمحفظة"
                  : "Open this card in Safari to add it to Wallet"}
              </p>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(window.location.href);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2000);
                }}
                className="w-full h-[46px] rounded-[12px] bg-[#A8532A] text-white text-[14px] font-semibold cursor-pointer"
              >
                {copiedLink
                  ? lang === "ar"
                    ? "تم نسخ اللينك ✓"
                    : "Link copied ✓"
                  : lang === "ar"
                  ? "انسخ اللينك"
                  : "Copy link"}
              </button>
            </div>
          ) : device === "desktop" ? (
            <div className="p-4 rounded-[16px] bg-white border border-[#EAE4DC] text-center">
              <p className="text-[14px] font-medium text-[#57534E]">
                {lang === "ar"
                  ? "افتح الكارت من موبايلك لإضافته للمحفظة"
                  : "Open this card on your phone to add it to Wallet"}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {walletState === "preparing" ? (
                <div className="w-full h-[56px] rounded-[16px] bg-[#1C1917]/80 text-white text-[15px] font-semibold flex items-center justify-center gap-2">
                  <span
                    aria-hidden="true"
                    className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin"
                  />
                  {lang === "ar" ? "بنجهز الكارت…" : "Preparing your card…"}
                </div>
              ) : walletState === "added" ? (
                <button
                  type="button"
                  onClick={() => openWallet()}
                  className="w-full h-[56px] rounded-[16px] bg-emerald-600 text-white text-[16px] font-semibold flex items-center justify-center gap-2"
                >
                  <span aria-hidden="true">✓</span>
                  {lang === "ar" ? "الكارت في محفظتك" : "Card is in your Wallet"}
                </button>
              ) : walletState === "failed" ? null : (
                <button
                  type="button"
                  onClick={() => openWallet()}
                  className="w-full h-[56px] rounded-[16px] bg-[#1C1917] text-white text-[17px] font-semibold flex items-center justify-center gap-2 transition-opacity duration-150 ease-out hover:opacity-95"
                >
                  {walletLabel}
                </button>
              )}

              {walletState === "failed" && (
                <div className="rounded-[16px] bg-red-50 border border-red-200 p-4 space-y-2 text-center">
                  <p className="text-[14px] font-semibold text-[#C0362C]">
                    {lang === "ar"
                      ? "مش قادرين نضيف الكارت للمحفظة دلوقتي."
                      : "We could not add the card to your Wallet right now."}
                  </p>
                  <button
                    type="button"
                    onClick={() => openWallet()}
                    className="h-[42px] px-5 rounded-[12px] bg-[#C0362C] text-white text-[14px] font-semibold"
                  >
                    {lang === "ar" ? "جرّب تاني" : "Try again"}
                  </button>
                </div>
              )}
            </div>
          )}

          {walletStatus === "pending" && (
            <p className="text-[14px] text-[#57534E] font-medium">
              {lang === "ar"
                ? "بنجهز كارتك، جرّب تاني بعد لحظة"
                : "Preparing your card, please try again in a moment"}
            </p>
          )}

          <p className="text-[13px] text-[#57534E]">
            {lang === "ar"
              ? "كارتك في المتصفح شغال دايمًا. أضف الكارت للشاشة الرئيسية عشان تفتحه بدوسة واحدة."
              : "Your web card always works. Add it to your home screen for one-tap access."}
          </p>
        </div>
      </div>
    </main>
  );
}
