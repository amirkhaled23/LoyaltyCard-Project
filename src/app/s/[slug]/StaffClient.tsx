"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  configureCameraTrack,
  decodePhotoFile,
  decodeVideoFrameWithJsQr,
  openRearCameraStream,
  setTrackTorch,
  setTrackZoom,
  type CameraZoomRange,
  type JsQrFn,
} from "@/lib/qr-scanner";
import { StampGrid } from "@/components/StampGrid";
import { LanguageToggle, useLanguage, type Language } from "@/lib/i18n";
import { Celebration } from "@/components/Celebration";
import { clampStamps } from "@/lib/stamps";
import { pointsForAmount } from "@/lib/loyalty";
import { textOnBrand } from "@/lib/color";
import { isHappyHourActive, type HappyHourConfig } from "@/lib/shop-extras";
import {
  addToOutbox,
  getMembersCache,
  getOutbox,
  removeFromOutbox,
  saveMembersCache,
  type CachedMember,
} from "@/lib/staff-idb";

function displayPhone(m: CachedMember): string {
  if (!m.phone) return `010* *** ${m.phone_last4}`;
  if (m.phone.startsWith("20") && m.phone.length === 12) {
    return `0${m.phone.slice(2)}`;
  }
  return m.phone;
}

const copy: Record<
  Language,
  {
    dashboard: string;
    staffPage: string;
    shopCode: string;
    signIn: string;
    loading: string;
    pinMissingSlug: string;
    pinRequired: string;
    pinWrong: string;
    network: string;
    online: string;
    offline: string;
    offlineNote: string;
    searchPlaceholder: string;
    scan: string;
    preparing: string;
    empty: string;
    addCustomer: string;
    willSync: string;
    rewardReady: string;
    of: (n: number, target: number) => string;
    rewardLine: (label: string) => string;
    nextRewardLine: (label: string) => string;
    close: string;
    confirmRedeem: string;
    confirmBody: (reward: string, name: string, spend: number, left: number) => string;
    yesRedeem: string;
    no: string;
    useReward: string;
    addStamp: string;
    photoCard: string;
    cameraFailed: string;
    cameraDenied: string;
    scanNoCard: string;
    scanJoinCode: string;
    scanHint: string;
    flashLabel: string;
    namePlaceholder: string;
    save: string;
    undoIn: (sec: number) => string;
    redeemedFor: (name: string) => string;
    stampSaved: (n: number, target: number) => string;
    stampFailed: string;
    cardFull: string;
    done: (n: number, target: number) => string;
    netDropped: (n: number, target: number) => string;
    redeemFailed: string;
    rewardNotReady: string;
    undoRedeemFailed: string;
    rewardUndone: (n: number, target: number) => string;
    goalToast: string;
    amountLabel: string;
    amountPlaceholder: string;
    willEarn: (n: number) => string;
    addPoints: string;
    adding: string;
    redeeming: string;
    pointsSaved: (n: number, target: number) => string;
    pointsOffline: string;
    amountTooSmall: string;
    pointsAlready: string;
    openCard: string;
    giftGive: string;
    giftAt: (n: number, unit: string) => string;
    giftTarget: (n: number, unit: string) => string;
    giftTaken: string;
    giftConfirmTitle: string;
    giftConfirmBody: (label: string, name: string) => string;
    yesGift: string;
    giftFailed: string;
    giftGiven: (label: string, name: string) => string;
  }
> = {
  en: {
    dashboard: "Dashboard",
    staffPage: "Staff page",
    shopCode: "Shop code",
    signIn: "Sign in",
    loading: "One moment…",
    pinMissingSlug: "This link has no shop code — open the correct staff link",
    pinRequired: "Type the shop code",
    pinWrong: "Wrong shop code",
    network: "The connection failed, try again",
    online: "Online",
    offline: "Offline",
    offlineNote: "You're offline. Stamps are counted and will sync automatically.",
    searchPlaceholder: "Phone or last 4 digits",
    scan: "Scan card",
    preparing: "Loading customers",
    empty: "No customer with those digits",
    addCustomer: "Add a new customer",
    willSync: "Will sync when back online",
    rewardReady: "Reward ready",
    of: (n, target) => `${n} of ${target}`,
    rewardLine: (label) => `Reward: ${label}`,
    nextRewardLine: (label) => `Next reward: ${label}`,
    close: "Close",
    confirmRedeem: "Confirm redemption",
    confirmBody: (reward, name, spend, left) =>
      left > 0
        ? `Redeem “${reward}” for ${name}? ${spend} come off the card and ${left} stay on it.`
        : `Redeem “${reward}” for ${name}? The card resets to zero.`,
    yesRedeem: "Yes, redeem",
    no: "No",
    useReward: "Use reward",
    addStamp: "+ Stamp",
    photoCard: "Take a photo of the card",
    namePlaceholder: "Name",
    save: "Save",
    undoIn: (sec) => `Undo (${sec})`,
    redeemedFor: (name) => `Redeemed a reward for ${name}`,
    stampSaved: (n, target) => `Saved — ${n} of ${target}. It counts when the connection returns`,
    stampFailed: "Couldn't record the stamp — try again",
    cardFull: "Card is full — redeem the reward first",
    done: (n, target) => `Done — ${n} of ${target}`,
    netDropped: (n, target) => `Connection dropped — ${n} of ${target} will count when it returns`,
    redeemFailed: "Couldn't redeem the reward — try again",
    rewardNotReady: "This card has no reward ready",
    undoRedeemFailed: "Couldn't undo the redemption",
    rewardUndone: (n, target) => `Redemption undone — ${n} of ${target}`,
    cameraFailed: "The camera isn't working — type the last 4 digits.",
    cameraDenied: "The camera is blocked. Allow it in the browser settings, or take a photo of the card.",
    scanNoCard: "That isn't a member's card. Point the camera at the QR on their card.",
    scanJoinCode:
      "That's the shop's own join code, not a member's card. Ask the customer to open their card.",
    scanHint: "Hold the phone ~25 cm away and center the QR inside the box.",
    flashLabel: "Flash",
    goalToast: "Reward ready — hand it over when they ask",
    amountLabel: "Amount spent (EGP)",
    amountPlaceholder: "150",
    willEarn: (n) => (n === 1 ? "Adds 1 point" : `Adds ${n} points`),
    addPoints: "+ Add points",
    adding: "Adding…",
    redeeming: "Redeeming…",
    pointsSaved: (n, target) => `Saved — ${n} of ${target} points`,
    pointsOffline: "Points need a connection — reconnect and try again",
    amountTooSmall: "That amount is less than one point",
    pointsAlready: "Already counted — nothing added twice",
    openCard: "Open the customer's card",
    giftGive: "Hand over",
    giftAt: (n, unit) => `${n} ${unit}`,
    giftTarget: (n, unit) => `${n} ${unit} · target`,
    giftTaken: "Taken this cycle",
    giftConfirmTitle: "Confirm gift",
    giftConfirmBody: (label, name) =>
      `Hand over “${label}” to ${name}? Nothing comes off their balance.`,
    yesGift: "Yes, hand it over",
    giftFailed: "Couldn't record the gift — try again",
    giftGiven: (label, name) => `Handed over “${label}” to ${name}`,
  },
  ar: {
    dashboard: "لوحة التحكم",
    staffPage: "صفحة الموظف",
    shopCode: "كود المحل",
    signIn: "دخول",
    loading: "لحظة...",
    pinMissingSlug: "اللينك ده مش فيه كود محل — افتح لينك صفحة الموظف الصح",
    pinRequired: "اكتب كود المحل",
    pinWrong: "كود المحل غلط",
    network: "النت فيه مشكلة، جرّب تاني",
    online: "متصل",
    offline: "من غير نت",
    offlineNote: "النت واقف. الستامبس بتتحسب وتترفع لوحدها.",
    // The isolate marks keep the digit inside the sentence: without them the
    // bidi algorithm throws the ٤ to the far edge and cuts the words around it.
    searchPlaceholder: "آخر \u2066٤\u2069 أرقام أو الرقم",
    scan: "امسح الكارت",
    preparing: "بنجهز الزباين",
    empty: "مفيش زبون بالأرقام دي",
    addCustomer: "ضيف زبون جديد",
    willSync: "هيتحسب لما النت يرجع",
    rewardReady: "مكافأة جاهزة",
    of: (n, target) => `${n} من ${target}`,
    rewardLine: (label) => `المكافأة: ${label}`,
    nextRewardLine: (label) => `المكافأة الجاية: ${label}`,
    close: "إغلاق",
    confirmRedeem: "تأكيد صرف المكافأة",
    confirmBody: (reward, name, spend, left) =>
      left > 0
        ? `هتصرف «${reward}» لـ ${name}؟ ${spend} هيتخصموا من الكارت و${left} هيفضلوا.`
        : `هتصرف «${reward}» لـ ${name} وهيرجع الكارت صفر. متأكد؟`,
    yesRedeem: "أيوة، اصرف",
    no: "لأ",
    useReward: "استخدم المكافأة",
    addStamp: "+ ستامب",
    photoCard: "صوّر الكارت بالكاميرا",
    namePlaceholder: "اسمك",
    save: "حفظ",
    undoIn: (sec) => `تراجع (${sec})`,
    redeemedFor: (name) => `صرفت مكافأة ${name}`,
    stampSaved: (n, target) => `اتحفظ — ${n} من ${target} وهيتحسب لما النت يرجع`,
    stampFailed: "مقدرناش نسجّل الستامب — جرّب تاني",
    cardFull: "الكارت كامل — اصرف المكافأة الأول",
    done: (n, target) => `تم — ${n} من ${target}`,
    netDropped: (n, target) => `النت قطع — ${n} من ${target} هيتحسب لما يرجع`,
    redeemFailed: "مقدرناش نصرف المكافأة — جرّب تاني",
    rewardNotReady: "المكافأة مش جاهزة على الكارت ده",
    undoRedeemFailed: "مقدرناش نرجّع المكافأة",
    rewardUndone: (n, target) => `رجّعنا المكافأة — ${n} من ${target}`,
    cameraFailed: "الكاميرا مش شغالة — اكتب آخر \u2066٤\u2069 أرقام.",
    cameraDenied: "الكاميرا مقفولة. اسمح بيها من إعدادات المتصفح، أو صوّر الكارت.",
    scanNoCard: "ده مش كارت عميل. وجّه الكاميرا على الـ QR اللي على كارته.",
    scanJoinCode: "ده كود تسجيل المحل، مش كارت عميل. اطلب من الزبون يفتح كارته.",
    scanHint: "امسك الموبايل على مسافة مريحة وحط الـ QR جوه المربع.",
    flashLabel: "فلاش",
    goalToast: "مكافأة جاهزة — سلّمها للزبون",
    amountLabel: "المبلغ المدفوع (بالجنيه)",
    amountPlaceholder: "١٥٠",
    willEarn: (n) => (n === 1 ? "هيتحسب نقطة واحدة" : `هيتحسب ${n} نقطة`),
    addPoints: "+ ضيف نقاط",
    adding: "بيتحسب…",
    redeeming: "بيتصرف…",
    pointsSaved: (n, target) => `اتحفظ — ${n} من ${target} نقطة`,
    pointsOffline: "النقاط محتاجة نت — ارجع للنت وجرّب تاني",
    amountTooSmall: "المبلغ ده أقل من نقطة واحدة",
    pointsAlready: "اتحسبت خلاص — مفيش حاجة اتضافت مرتين",
    openCard: "افتح كارت العميل",
    giftGive: "سلّمها",
    giftAt: (n, unit) => `${n} ${unit}`,
    giftTarget: (n, unit) => `${n} ${unit} · الهدف`,
    giftTaken: "اتسلّمت في الدورة دي",
    giftConfirmTitle: "تأكيد تسليم الهدية",
    giftConfirmBody: (label, name) =>
      `هتسلّم «${label}» لـ ${name}؟ مفيش حاجة هتتخصم من رصيده.`,
    yesGift: "أيوة، سلّمها",
    giftFailed: "مقدرناش نسجل الهدية — جرّب تاني",
    giftGiven: (label, name) => `اتسلّمت «${label}» لـ ${name}`,
  },
};

interface ShopInfo {
  id: string;
  name: string;
  slug: string;
  brandColor: string;
  rewardTarget: number;
  rewardLabel: string;
  /** The ladder, so a full card names the reward the balance actually buys. */
  rewardTiers?: { at: number; label: string }[];
  loyaltyMode: "stamps" | "points" | "both";
  /** The shop's chosen stamp shape, drawn in every circle. */
  stampShape?: string;
  egpPerPoint: number;
  pointsTarget: number;
  happyHour?: HappyHourConfig;
  branches?: { id: string; name: string }[];
}

type LiveShopPatch = Partial<
  Pick<
    ShopInfo,
    | "rewardTarget"
    | "rewardLabel"
    | "rewardTiers"
    | "loyaltyMode"
    | "pointsTarget"
    | "egpPerPoint"
  >
>;

export function StaffClient({
  shop: initialShop,
  initialAuthenticated,
}: {
  shop: ShopInfo;
  initialAuthenticated: boolean;
}) {
  const [shop, setShop] = useState<ShopInfo>(initialShop);
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinLoading, setPinLoading] = useState(false);

  const { lang } = useLanguage();
  const t = copy[lang];
  const [online, setOnline] = useState(true);
  const [query, setQuery] = useState("");
  const [members, setMembers] = useState<CachedMember[]>([]);
  const [queuedMemberIds, setQueuedMemberIds] = useState<Set<string>>(
    new Set()
  );
  const [outboxCount, setOutboxCount] = useState(0);
  const [syncingOutbox, setSyncingOutbox] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<string>(() => {
    const list = initialShop.branches || [];
    if (list.length < 2) return "";
    return list[0].name;
  });
  const [selected, setSelected] = useState<CachedMember | null>(null);
  // The amount the staff typed for a points card. Cleared for every new member.
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyKind, setBusyKind] = useState<"stamp" | "points" | "gift" | "redeem" | null>(null);
  const [redeemConfirm, setRedeemConfirm] = useState(false);
  // The gifts along the way this member already took this cycle, and the one
  // waiting for a yes on the confirm sheet.
  const [giftsTaken, setGiftsTaken] = useState<number[]>([]);
  // False until the taken state has been read for this member: until then the
  // panel shows no hand-over, so it can never offer a gift already taken.
  const [giftsLoaded, setGiftsLoaded] = useState(false);
  const [giftConfirm, setGiftConfirm] = useState<{ at: number; label: string } | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [goalBurst, setGoalBurst] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [toastTone, setToastTone] = useState<"ok" | "error">("ok");
  const [undoState, setUndoState] = useState<{
    memberId: string;
    memberName: string;
    key: string;
    secondsLeft: number;
    isPoints?: boolean;
  } | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [zoomRange, setZoomRange] = useState<CameraZoomRange | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [addErrors, setAddErrors] = useState<{
    name?: string;
    phone?: string;
    form?: string;
  }>({});
  const onBrand = textOnBrand(shop.brandColor);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const pinInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const torchOnRef = useRef(false);
  const lookupBusyRef = useRef(false);
  const lastBadRawRef = useRef<{ value: string; at: number } | null>(null);
  const scanFailCount = useRef(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keyboard ergonomics: "/" focuses search, Escape closes open dialogs
  useEffect(() => {
    if (!authenticated) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (giftConfirm) {
          setGiftConfirm(null);
          return;
        }
        if (redeemConfirm) {
          setRedeemConfirm(false);
          return;
        }
        if (selected) {
          setSelected(null);
          return;
        }
        if (scannerOpen) {
          setScannerOpen(false);
          return;
        }
        if (addOpen) {
          setAddOpen(false);
          setAddErrors({});
          return;
        }
      }
      if (e.key === "/" && !selected && !scannerOpen && !addOpen) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [authenticated, selected, scannerOpen, addOpen, redeemConfirm, giftConfirm]);

  // Register Service Worker under /s/
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/s/", updateViaCache: "none" })
        .catch(() => {});
    }
  }, []);

  // Track online/offline
  useEffect(() => {
    setOnline(navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    const list = shop.branches || [];
    if (list.length < 2) return;
    try {
      const saved = window.localStorage.getItem(`seal_staff_branch:${shop.slug}`);
      if (saved && list.some((b) => b.name === saved)) {
        setSelectedBranch(saved);
      } else {
        setSelectedBranch(list[0].name);
      }
    } catch {
      // Ignore storage errors
    }
  }, [shop.slug, shop.branches]);

  const activeBranch =
    shop.branches && shop.branches.length >= 2 ? selectedBranch : "";

  const refreshOutboxBadges = useCallback(async () => {
    try {
      const items = await getOutbox();
      setQueuedMemberIds(new Set(items.map((i) => i.memberId)));
      setOutboxCount(items.length);
    } catch {
      // Ignore IDB errors
    }
  }, []);

  const applyLiveShop = useCallback((patch?: LiveShopPatch) => {
    if (!patch) return;
    setShop((prev) => ({
      ...prev,
      ...(typeof patch.rewardTarget === "number"
        ? { rewardTarget: patch.rewardTarget }
        : {}),
      ...(typeof patch.rewardLabel === "string"
        ? { rewardLabel: patch.rewardLabel }
        : {}),
      ...(Array.isArray(patch.rewardTiers)
        ? { rewardTiers: patch.rewardTiers }
        : {}),
      ...(patch.loyaltyMode === "stamps" ||
      patch.loyaltyMode === "points" ||
      patch.loyaltyMode === "both"
        ? { loyaltyMode: patch.loyaltyMode }
        : {}),
      ...(typeof patch.pointsTarget === "number"
        ? { pointsTarget: patch.pointsTarget }
        : {}),
      ...(typeof patch.egpPerPoint === "number"
        ? { egpPerPoint: patch.egpPerPoint }
        : {}),
    }));
  }, []);

  const syncMembers = useCallback(async () => {
    try {
      const res = await fetch("/api/staff/search?sync=1");
      if (res.ok) {
        const data = (await res.json()) as {
          members: CachedMember[];
          shop?: LiveShopPatch;
        };
        applyLiveShop(data.shop);
        await saveMembersCache(data.members);
        if (!query) {
          setMembers(data.members);
        }
      }
    } catch {
      // Offline: load from cache
      const cached = await getMembersCache();
      if (!query) {
        setMembers(cached);
      }
    }
  }, [query, applyLiveShop]);

  const replayOutbox = useCallback(async () => {
    if (!navigator.onLine) return;
    setSyncingOutbox(true);
    try {
      const items = await getOutbox();
      if (items.length === 0) return;
      for (const item of items) {
        const endpoint =
          item.kind === "stamp" ? "/api/staff/stamp" : "/api/staff/redeem";
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            memberId: item.memberId,
            idempotencyKey: item.idempotencyKey,
            ...(typeof item.amount === "number" ? { amount: item.amount } : {}),
            ...(item.branchName ? { branchName: item.branchName } : {}),
          }),
        });
        if (
          res.ok ||
          res.status === 400 ||
          res.status === 404 ||
          res.status === 429
        ) {
          await removeFromOutbox(item.id);
        } else {
          break;
        }
      }
      await refreshOutboxBadges();
      await syncMembers();
    } catch {
      // Will retry on next interval
    } finally {
      setSyncingOutbox(false);
    }
  }, [refreshOutboxBadges, syncMembers]);

  useEffect(() => {
    if (!authenticated) return;
    void refreshOutboxBadges();
    void syncMembers();
    void replayOutbox();

    const interval = setInterval(() => {
      void replayOutbox();
    }, 20_000);

    const onOnline = () => {
      void replayOutbox();
    };
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(interval);
      window.removeEventListener("online", onOnline);
    };
  }, [authenticated, refreshOutboxBadges, syncMembers, replayOutbox]);

  // Search handler: instant IDB filter + server fetch
  useEffect(() => {
    if (!authenticated) return;
    let active = true;

    const runSearch = async () => {
      const rawDigits = query.replace(/\D/g, "");
      const clean = rawDigits.replace(/^20/, "").replace(/^0+/, "").slice(-9);
      try {
        const cached = await getMembersCache();
        const text = query.trim().toLowerCase();
        // No cap here: the list is the shop's members, all of them. A member
        // who joined a minute ago must be on it, not pushed off the end.
        const filtered = cached.filter((m) => {
          if (clean) {
            const mDigits = (m.phone || m.phone_last4)
              .replace(/\D/g, "")
              .replace(/^20/, "")
              .replace(/^0+/, "");
            return mDigits.includes(clean);
          }
          // A name, not a number: match the name on the card.
          if (text) return (m.name || "").toLowerCase().includes(text);
          return true;
        });
        if (active) setMembers(filtered);
      } catch {
        // Ignore IDB error
      }

      if (navigator.onLine) {
        try {
          const res = await fetch(
            `/api/staff/search?q=${encodeURIComponent(clean)}`
          );
          if (res.ok && active) {
            const data = (await res.json()) as {
              members: CachedMember[];
              shop?: LiveShopPatch;
            };
            applyLiveShop(data.shop);
            setMembers(data.members);
          }
        } catch {
          // Keep cached results
        }
      }
      if (active) setLoading(false);
    };

    void runSearch();
    return () => {
      active = false;
    };
  }, [query, authenticated, applyLiveShop]);

  function showToast(msg: string, tone: "ok" | "error" = "ok") {
    setToast(msg);
    setToastTone(tone);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(
      () => setToast(null),
      tone === "error" ? 4000 : 2000
    );
  }

  // Countdown for the 30-second undo window after a redemption
  useEffect(() => {
    if (!undoState) return;
    if (undoState.secondsLeft <= 0) {
      setUndoState(null);
      return;
    }
    const id = setTimeout(() => {
      setUndoState((prev) =>
        prev ? { ...prev, secondsLeft: prev.secondsLeft - 1 } : prev
      );
    }, 1000);
    return () => clearTimeout(id);
  }, [undoState]);

  async function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPinError(null);

    if (!shop.slug.trim()) {
      setPinError(t.pinMissingSlug);
      pinInputRef.current?.focus();
      return;
    }

    if (!pin.trim()) {
      setPinError(t.pinRequired);
      pinInputRef.current?.focus();
      return;
    }

    setPinLoading(true);
    try {
      const res = await fetch("/api/staff/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: shop.slug, pin }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setPinError(lang === "en" ? t.pinWrong : data.error || t.pinWrong);
        setPinLoading(false);
        return;
      }
      setAuthenticated(true);
    } catch {
      setPinError(t.network);
    } finally {
      setPinLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/staff/session", { method: "DELETE" });
    setAuthenticated(false);
    setPin("");
  }

  async function handleStamp() {
    if (!selected || busy) return;
    const target = selected;
    const before = target.stamps;
    const optimistic = before + 1;
    const uuid = crypto.randomUUID();

    setBusy(true);
    setBusyKind("stamp");
    setRedeemConfirm(false);
    // Optimistic: the list shows the new count straight away.
    setMembers((prev) =>
      prev.map((m) => (m.id === target.id ? { ...m, stamps: optimistic } : m))
    );
    setSelected(null);
    setQuery("");

    const rollback = (message: string) => {
      setMembers((prev) =>
        prev.map((m) => (m.id === target.id ? { ...m, stamps: before } : m))
      );
      showToast(message, "error");
    };

    if (!navigator.onLine) {
      await addToOutbox({
        id: uuid,
        memberId: target.id,
        kind: "stamp",
        idempotencyKey: uuid,
        createdAt: Date.now(),
        ...(activeBranch ? { branchName: activeBranch } : {}),
      });
      await refreshOutboxBadges();
      showToast(t.stampSaved(optimistic, shop.rewardTarget));
      setBusy(false);
      return;
    }

    try {
      const res = await fetch("/api/staff/stamp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: target.id,
          idempotencyKey: uuid,
          ...(activeBranch ? { branchName: activeBranch } : {}),
        }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        rollback(errData.error || t.stampFailed);
        return;
      }

      type StampResult = {
        stamps: number;
        reward_target: number;
        applied: boolean;
        happy_hour?: boolean;
      };
      const data = (await res.json()) as StampResult;

      // One tap is one stamp: no confirmation step and no undo window. If the
      // server did not actually add it, say so instead of showing a count that
      // only exists on this screen.
      if (data.applied === false) {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === target.id ? { ...m, stamps: data.stamps } : m
          )
        );
        showToast(t.cardFull, "error");
        return;
      }

      setMembers((prev) =>
        prev.map((m) => (m.id === target.id ? { ...m, stamps: data.stamps } : m))
      );
      if (data.stamps >= data.reward_target && before < data.reward_target) {
        // The real moment: this stamp completed the card.
        setGoalBurst(true);
        setTimeout(() => setGoalBurst(false), 2000);
        showToast(t.goalToast);
      } else {
        const hhNote = data.happy_hour
          ? lang === "ar"
            ? " (×2 ساعة السعادة)"
            : " (2× Happy Hour)"
          : "";
        showToast(`${t.done(data.stamps, data.reward_target)}${hhNote}`);
      }
      searchInputRef.current?.focus();
    } catch {
      // Network dropped mid-request: queue it so the stamp is not lost.
      await addToOutbox({
        id: uuid,
        memberId: target.id,
        kind: "stamp",
        idempotencyKey: uuid,
        createdAt: Date.now(),
        ...(activeBranch ? { branchName: activeBranch } : {}),
      });
      await refreshOutboxBadges();
      showToast(t.stampSaved(optimistic, shop.rewardTarget));
    } finally {
      setBusy(false);
    }
  }

  /**
   * Open a customer's sheet with everything it shows already in hand. The member
   * row from /api/staff/search carries the card type, the count, and the gifts
   * already taken this cycle, so the sheet paints complete on its first frame:
   * no request on open, and nothing appears or moves after it opens.
   */
  const openMember = useCallback((m: CachedMember) => {
    setAmount("");
    setGiftConfirm(null);
    setRedeemConfirm(false);
    // The gift state ships with the member, so it is known at open time. A row
    // cached before this field existed reads as "none taken", and the gift
    // endpoint still refuses a second hand-over, so nothing is double-gifted.
    setGiftsTaken(Array.isArray(m.gifts_taken) ? m.gifts_taken : []);
    setGiftsLoaded(true);
    setSelected(m);
  }, []);

  async function handleAddPoints() {
    if (!selected || busy) return;
    const value = Number(amount);
    const baseEarned = pointsForAmount(value, shop.egpPerPoint);
    if (baseEarned < 1) {
      showToast(t.amountTooSmall, "error");
      return;
    }
    const target = selected;
    const uuid = crypto.randomUUID();
    const hhActive = Boolean(shop.happyHour && isHappyHourActive(shop.happyHour));
    const optimisticPts =
      Math.max(0, Number(target.points ?? 0) || 0) +
      baseEarned * (hhActive ? 2 : 1);

    const queuePointsOffline = async () => {
      await addToOutbox({
        id: uuid,
        memberId: target.id,
        kind: "stamp",
        amount: value,
        idempotencyKey: uuid,
        createdAt: Date.now(),
        ...(activeBranch ? { branchName: activeBranch } : {}),
      });
      setMembers((prev) =>
        prev.map((m) =>
          m.id === target.id
            ? { ...m, program: "points", points: optimisticPts }
            : m
        )
      );
      setSelected(null);
      setQuery("");
      await refreshOutboxBadges();
      showToast(
        lang === "ar"
          ? `${t.pointsSaved(optimisticPts, shop.pointsTarget)} — هتترفع أول ما النت يرجع`
          : `${t.pointsSaved(optimisticPts, shop.pointsTarget)} — queued offline`
      );
    };

    if (!navigator.onLine) {
      setBusy(true);
      setBusyKind("points");
      try {
        await queuePointsOffline();
      } finally {
        setBusy(false);
      }
      return;
    }

    setBusy(true);
    setBusyKind("points");
    try {
      const res = await fetch("/api/staff/stamp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: target.id,
          idempotencyKey: uuid,
          amount: value,
          ...(activeBranch ? { branchName: activeBranch } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        points?: number;
        points_target?: number;
        applied?: boolean;
        duplicate?: boolean;
        happy_hour?: boolean;
        error?: string;
      };
      if (!res.ok || typeof data.points !== "number") {
        showToast(data.error || t.stampFailed, "error");
        return;
      }
      // The server has already awarded this exact tap: show the real balance
      // and say so, instead of pretending it earned twice.
      if (data.duplicate) {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === target.id ? { ...m, program: "points", points: data.points } : m
          )
        );
        setSelected(null);
        setQuery("");
        showToast(t.pointsAlready);
        return;
      }
      const next = data.points;
      const goal = data.points_target ?? shop.pointsTarget;
      setMembers((prev) =>
        prev.map((m) =>
          m.id === target.id ? { ...m, program: "points", points: next } : m
        )
      );
      setSelected(null);
      setQuery("");
      if (next >= goal && (Number(target.points ?? 0) || 0) < goal) {
        setGoalBurst(true);
        setTimeout(() => setGoalBurst(false), 2000);
        showToast(t.goalToast);
      } else {
        const hhNote = data.happy_hour
          ? lang === "ar"
            ? " (×2 ساعة السعادة)"
            : " (2× Happy Hour)"
          : "";
        showToast(`${t.pointsSaved(next, goal)}${hhNote}`);
      }
      searchInputRef.current?.focus();
    } catch {
      await queuePointsOffline();
    } finally {
      setBusy(false);
    }
  }

  function requestRedeem() {
    if (!selected || busy) return;
    setRedeemConfirm(true);
  }

  async function handleGift() {
    if (!selected || !giftConfirm || busy) return;
    // A gift handed over in this cycle is done: the row shows the taken state
    // and there is nothing left to confirm.
    if (giftsTaken.includes(giftConfirm.at)) {
      setGiftConfirm(null);
      return;
    }
    const target = selected;
    const gift = giftConfirm;
    const uuid = crypto.randomUUID();
    setBusy(true);
    setGiftConfirm(null);
    try {
      const res = await fetch("/api/staff/gift", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId: target.id, at: gift.at, idempotencyKey: uuid }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        applied?: boolean;
        gifts_taken?: number[];
        error?: string;
      };
      if (Array.isArray(data.gifts_taken)) {
        const freshGifts = data.gifts_taken;
        setGiftsTaken(freshGifts);
        setGiftsLoaded(true);
        setMembers((prev) =>
          prev.map((m) => (m.id === target.id ? { ...m, gifts_taken: freshGifts } : m))
        );
        setSelected((prev) =>
          prev && prev.id === target.id ? { ...prev, gifts_taken: freshGifts } : prev
        );
      }
      if (!res.ok || !data.applied) {
        showToast(data.error || t.giftFailed, "error");
        return;
      }
      showToast(t.giftGiven(gift.label, target.name));
    } catch {
      showToast(t.network, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleRedeem() {
    if (!selected || busy) return;
    const target = selected;
    const uuid = crypto.randomUUID();
    setBusy(true);
    setBusyKind("redeem");
    setRedeemConfirm(false);

    try {
      const res = await fetch("/api/staff/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: target.id,
          idempotencyKey: uuid,
          ...(activeBranch ? { branchName: activeBranch } : {}),
        }),
      });
      if (!res.ok) {
        showToast(t.redeemFailed, "error");
        return;
      }
      const data = (await res.json()) as {
        stamps: number;
        reward_target: number;
        points?: number;
        points_target?: number;
        applied?: boolean;
      };
      if (data.applied === false) {
        showToast(t.rewardNotReady, "error");
        return;
      }
      setMembers((prev) =>
        prev.map((m) =>
          m.id === target.id
            ? {
                ...m,
                stamps: data.stamps,
                gifts_taken: [],
                ...(typeof data.points === "number" ? { points: data.points } : {}),
              }
            : m
        )
      );
      setSelected(null);
      setQuery("");
      // Offer undo for both stamp and points redemptions using the exact
      // recorded redemption event delta.
      setUndoState({
        memberId: target.id,
        memberName: target.name,
        key: uuid,
        secondsLeft: 30,
        isPoints: onPointsCard(target),
      });
      showToast(
        typeof data.points === "number"
          ? t.done(data.points, data.points_target ?? shop.pointsTarget)
          : t.done(data.stamps, data.reward_target)
      );
      searchInputRef.current?.focus();
    } catch {
      showToast(t.network, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleUndo() {
    if (!undoState) return;
    const state = undoState;
    setUndoState(null);
    try {
      const res = await fetch("/api/staff/redeem/undo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: state.memberId,
          idempotencyKey: state.key,
        }),
      });
      const data = (await res.json()) as {
        stamps?: number;
        points?: number;
        points_target?: number;
        reward_target?: number;
        error?: string;
      };
      if (!res.ok) {
        showToast(data.error || t.undoRedeemFailed, "error");
        return;
      }
      if (state.isPoints && typeof data.points === "number") {
        const restoredPts = data.points;
        setMembers((prev) =>
          prev.map((m) => (m.id === state.memberId ? { ...m, points: restoredPts } : m))
        );
        showToast(t.rewardUndone(restoredPts, data.points_target ?? shop.pointsTarget));
        return;
      }
      if (typeof data.stamps !== "number") {
        showToast(t.undoRedeemFailed, "error");
        return;
      }
      const restored = data.stamps;
      setMembers((prev) =>
        prev.map((m) => (m.id === state.memberId ? { ...m, stamps: restored } : m))
      );
      showToast(t.rewardUndone(restored, data.reward_target ?? shop.rewardTarget));
    } catch {
      showToast(t.network, "error");
    }
  }

  async function handleTokenLookup(raw: string): Promise<boolean> {
    const text = raw.trim();
    if (!text) return false;
    if (lookupBusyRef.current) return false;
    const now = Date.now();
    if (
      lastBadRawRef.current &&
      lastBadRawRef.current.value === text &&
      now - lastBadRawRef.current.at < 1500
    ) {
      return false;
    }

    // A member's card QR is the card URL; a wallet pass carries the same URL.
    const match = text.match(/\/c\/([A-Za-z0-9_-]+)/);
    // The poster on the counter is the shop's join code. Scanning it used to
    // look up a "member" with a whole URL as the token, fail twice, and then
    // blame the camera.
    if (!match && /\/j\/|\/s\//.test(text)) {
      lastBadRawRef.current = { value: text, at: now };
      setScannerError(t.scanJoinCode);
      return false;
    }
    const token = match ? match[1] : /^[A-Za-z0-9_-]{8,}$/.test(text) ? text : "";
    if (!token) {
      lastBadRawRef.current = { value: text, at: now };
      setScannerError(t.scanNoCard);
      return false;
    }

    lookupBusyRef.current = true;
    try {
      try {
        if (navigator.onLine) {
          const res = await fetch(
            `/api/staff/search?token=${encodeURIComponent(token)}`
          );
          if (res.ok) {
            const data = (await res.json()) as { members: CachedMember[] };
            if (data.members.length > 0) {
              lastBadRawRef.current = null;
              navigator.vibrate?.(40);
              setScannerError(null);
              setScannerOpen(false);
              openMember(data.members[0]);
              return true;
            }
          }
        }
      } catch {
        // Offline fallback below
      }

      // Offline QR lookup straight from IndexedDB customer cache.
      try {
        const cached = await getMembersCache();
        const hit = cached.find((m) => m.card_token === token);
        if (hit) {
          lastBadRawRef.current = null;
          navigator.vibrate?.(40);
          setScannerError(null);
          setScannerOpen(false);
          openMember(hit);
          return true;
        }
      } catch {
        // Ignore IDB errors
      }
      lastBadRawRef.current = { value: text, at: Date.now() };
      scanFailCount.current += 1;
      if (scanFailCount.current >= 2) {
        setScannerError(t.scanNoCard);
      }
      return false;
    } finally {
      lookupBusyRef.current = false;
    }
  }

  // Camera scanner effect
  useEffect(() => {
    if (!scannerOpen) return;
    let stream: MediaStream | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let active = true;
    let currentTrack: MediaStreamTrack | null = null;
    torchOnRef.current = false;
    scanFailCount.current = 0;
    lastBadRawRef.current = null;
    lookupBusyRef.current = false;
    setZoomRange(null);
    setZoomLevel(1);
    setTorchSupported(false);
    setTorchOn(false);

    const schedule = (fn: () => void, delayMs = 90) => {
      if (!active) return;
      timerId = setTimeout(fn, delayMs);
    };

    const startCamera = async () => {
      try {
        stream = await openRearCameraStream();
        if (!active) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }

        const config = await configureCameraTrack(stream);
        currentTrack = config.track;
        trackRef.current = config.track;
        if (active) {
          setZoomRange(config.zoomRange);
          setZoomLevel(config.initialZoom);
          setTorchSupported(config.torchSupported);
        }

        if (videoRef.current && active) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const BarcodeDetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => {
              detect: (
                src: HTMLVideoElement
              ) => Promise<Array<{ rawValue: string }>>;
            };
          }
        ).BarcodeDetector;

        // Restrict to qr_code only for speed, and verify one dry call succeeds
        // before trusting the native detector over the multi-pass jsQR loop.
        let detector: {
          detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
        } | null = null;
        if (BarcodeDetectorCtor && videoRef.current) {
          try {
            const candidate = new BarcodeDetectorCtor({ formats: ["qr_code"] });
            await candidate.detect(videoRef.current);
            detector = candidate;
          } catch {
            detector = null;
          }
        }

        if (detector && videoRef.current) {
          const tickNative = async () => {
            if (!active || !videoRef.current) return;
            const v = videoRef.current;
            if (v.readyState >= v.HAVE_CURRENT_DATA && v.videoWidth > 0) {
              try {
                const codes = await detector!.detect(v);
                if (codes.length > 0 && codes[0].rawValue) {
                  if (await handleTokenLookup(codes[0].rawValue)) return;
                }
              } catch {
                // Ignore transient frame error
              }
            }
            schedule(() => void tickNative(), 90);
          };
          schedule(() => void tickNative(), 60);
        } else if (videoRef.current) {
          // Load jsQR once per scanner open instead of dynamic-importing on every frame.
          const { default: jsQR } = await import("jsqr");
          if (!active || !videoRef.current) return;
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (!ctx) return;
          const jsQrFn = jsQR as unknown as JsQrFn;
          let passIndex = 0;

          const tickJsQr = async () => {
            if (!active || !videoRef.current) return;
            const v = videoRef.current;
            if (v.readyState >= v.HAVE_CURRENT_DATA && v.videoWidth > 0) {
              try {
                const raw = decodeVideoFrameWithJsQr(v, canvas, ctx, jsQrFn, passIndex);
                passIndex = (passIndex + 1) % 3;
                if (raw && (await handleTokenLookup(raw))) return;
              } catch {
                // Ignore transient frame error
              }
            }
            schedule(() => void tickJsQr(), 90);
          };
          schedule(() => void tickJsQr(), 60);
        }
      } catch (err) {
        // Keep the sheet open: the photo fallback lives in it, and closing it
        // left staff with nothing but a line of text.
        const denied =
          err instanceof DOMException &&
          (err.name === "NotAllowedError" || err.name === "SecurityError");
        setScannerError(denied ? t.cameraDenied : t.cameraFailed);
      }
    };

    void startCamera();
    return () => {
      active = false;
      if (timerId !== null) clearTimeout(timerId);
      if (currentTrack && torchOnRef.current) {
        void setTrackTorch(currentTrack, false);
        torchOnRef.current = false;
      }
      trackRef.current = null;
      stream?.getTracks().forEach((tr) => tr.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scannerOpen]);

  async function handleFallbackPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const raw = await decodePhotoFile(file);
    if (raw) {
      await handleTokenLookup(raw);
    } else {
      setScannerError(t.scanNoCard);
    }
  }

  async function handleZoomSelect(nextZoom: number) {
    const ok = await setTrackZoom(trackRef.current, nextZoom);
    if (ok) setZoomLevel(nextZoom);
  }

  async function handleTorchToggle() {
    const next = !torchOn;
    const ok = await setTrackTorch(trackRef.current, next);
    if (ok) {
      torchOnRef.current = next;
      setTorchOn(next);
    }
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    setAddErrors({});
    if (!newName.trim()) {
      setAddErrors({
        name: lang === "ar" ? "اكتب اسم العميل" : "Enter the customer's name",
      });
      return;
    }
    if (newPhone.replace(/\D/g, "").length < 8) {
      setAddErrors({
        phone:
          lang === "ar"
            ? "اكتب رقم موبايل صحيح"
            : "Enter a valid mobile number",
      });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/staff/member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), phone: newPhone.trim() }),
      });
      const data = (await res.json()) as {
        member?: CachedMember;
        error?: string;
      };
      if (!res.ok || !data.member) {
        setAddErrors({
          form:
            data.error ||
            (lang === "ar"
              ? "مقدرناش نضيف العميل — جرّب تاني"
              : "Could not add customer — try again"),
        });
        return;
      }
      setAddOpen(false);
      setNewName("");
      setNewPhone("");
      setAddErrors({});
      setMembers((prev) => [
        data.member!,
        ...prev.filter((m) => m.id !== data.member!.id),
      ]);
      openMember(data.member);
      void syncMembers();
    } catch {
      setAddErrors({ form: t.network });
    } finally {
      setBusy(false);
    }
  }

  if (!authenticated) {
    return (
      <main className="min-h-dvh flex items-center justify-center p-5 bg-[#FBF8F4]">
        <form
          onSubmit={handlePinSubmit}
          className="w-full max-w-[360px] bg-white rounded-[22px] p-6 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,.06),0_8px_24px_rgba(28,25,23,.06)] space-y-4"
        >
          <div>
            <p className="text-[14px] text-[#57534E]">{shop.name}</p>
            <h1 className="font-display text-[22px] font-semibold text-[#1C1917]">
              {t.staffPage}
            </h1>
          </div>

          <div>
            <label
              htmlFor="staff-pin"
              className="block text-[14px] font-medium text-[#1C1917] mb-1.5"
            >
              {t.shopCode}
            </label>
            <input
              id="staff-pin"
              ref={pinInputRef}
              type="password"
              inputMode="numeric"
              autoFocus
              dir="ltr"
              value={pin}
              aria-invalid={pinError ? true : undefined}
              aria-describedby={pinError ? "staff-pin-error" : undefined}
              onChange={(e) => {
                setPin(e.target.value);
                if (pinError) setPinError(null);
              }}
              className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] text-[20px] text-center tracking-widest tabular-nums focus:outline-2 focus:outline-[#A8532A]"
            />
          </div>

          {pinError && (
            <p
              id="staff-pin-error"
              className="text-[14px] text-[#C0362C] font-medium"
              role="alert"
            >
              {pinError}
            </p>
          )}

          <button
            type="submit"
            disabled={pinLoading}
            className="w-full h-[56px] rounded-[16px] text-[17px] font-semibold cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: shop.brandColor, color: onBrand }}
          >
            {pinLoading ? t.loading : t.signIn}
          </button>

          <a
            href="/app"
            className="w-full min-h-[44px] inline-flex items-center justify-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917]"
          >
            {t.dashboard}
          </a>
        </form>
      </main>
    );
  }

  // The card type belongs to the shop, so this screen follows the shop and not
  // the member row: switching the shop switches what the counter sees. A shop
  // still stored as "both" keeps each member's own card as the tiebreak.
  const shopIsPoints = shop.loyaltyMode === "points";
  function onPointsCard(m: CachedMember): boolean {
    return shop.loyaltyMode === "both" ? m.program === "points" : shopIsPoints;
  }
  // Every count, target and reward-ready state on this screen goes through
  // these three, so a points shop never shows stamps.
  function countOf(m: CachedMember): number {
    // The member's real count, not clamped to the target: a card with 18 stamps
    // of 8 has two rewards waiting, and the row has to say so.
    return onPointsCard(m)
      ? Math.max(0, Number(m.points ?? 0) || 0)
      : Math.max(0, Number(m.stamps ?? 0) || 0);
  }
  function targetOf(m: CachedMember): number {
    return onPointsCard(m) ? shop.pointsTarget : shop.rewardTarget;
  }
  function readyOf(m: CachedMember): boolean {
    return countOf(m) >= targetOf(m);
  }

  /** The rungs below the card's target: gifts along the way, not the cycle reward. */
  function milestonesOf(m: CachedMember): { at: number; label: string }[] {
    const target = targetOf(m);
    return [...(shop.rewardTiers || [])]
      .filter(
        (tier) =>
          Number.isFinite(tier?.at) &&
          Math.round(tier.at) > 0 &&
          Math.round(tier.at) < target
      )
      .map((tier) => ({ at: Math.round(tier.at), label: String(tier.label ?? "").trim() }))
      .sort((a, b) => a.at - b.at);
  }

  /** "4 stamps" / "188 points", in the card's own unit and language. */
  function giftUnit(m: CachedMember): string {
    if (onPointsCard(m)) return lang === "ar" ? "نقطة" : "points";
    return lang === "ar" ? "ختم" : "stamps";
  }

  /**
   * The name of the reward the panel is about to hand over, by the same rule
   * the customer card uses: the next rung up while the card is still climbing,
   * and the rung on the target once the card is full. One name for the line and
   * for the confirmation; the two used to disagree.
   */
  function rewardNameFor(m: CachedMember): string {
    const target = targetOf(m);
    const balance = countOf(m);
    const tiers = [...(shop.rewardTiers || [])]
      .filter((tier) => Number.isFinite(tier?.at) && Math.round(tier.at) > 0)
      .sort((a, b) => a.at - b.at);
    const top = tiers.length > 0 ? tiers[tiers.length - 1] : null;
    const topLabel = top ? String(top.label ?? "").trim() : "";
    if (balance >= target) {
      return top && Math.round(top.at) === target && topLabel
        ? topLabel
        : shop.rewardLabel;
    }
    const next = tiers.find(
      (tier) => Math.round(tier.at) > balance && Math.round(tier.at) <= target
    );
    const nextLabel = next ? String(next.label ?? "").trim() : "";
    return nextLabel || shop.rewardLabel;
  }

  const sortedMembers = [...members].sort((a, b) => {
    const aReady = readyOf(a) ? 1 : 0;
    const bReady = readyOf(b) ? 1 : 0;
    return bReady - aReady;
  });

  // The panel's two hand-over lists for the open member: the reward sitting on
  // the target once the card is full, and the gifts along the way that are
  // within reach. Both wait for the taken state, so a gift already handed over
  // this cycle is never offered a second time.
  const atTarget = selected ? readyOf(selected) : false;
  // Every gift row comes from the member the staff list already loaded, so the
  // sheet never waits on a request and nothing here can appear after it opens.
  const openGifts = selected
    ? milestonesOf(selected).filter(
        (tier) => countOf(selected) >= tier.at || giftsTaken.includes(tier.at)
      )
    : [];
  const giftPending =
    giftConfirm && giftsLoaded && !giftsTaken.includes(giftConfirm.at)
      ? giftConfirm
      : null;

  return (
    <main className="min-h-dvh bg-[#FBF8F4] pb-24 overflow-x-hidden">
      {/* Top bar */}
      <header className="sticky top-0 z-10 bg-[#FBF8F4]/95 border-b border-[#EAE4DC] px-4 sm:px-5 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <a
            href="/app"
            className="h-11 px-3.5 shrink-0 whitespace-nowrap inline-flex items-center rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
          >
            {t.dashboard}
          </a>
          <h1
            className="font-semibold text-[15px] sm:text-[16px] text-[#1C1917] truncate min-w-0"
            title={shop.name}
          >
            {shop.name}
          </h1>
          {shop.happyHour && isHappyHourActive(shop.happyHour) && (
            <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#A8532A] text-white text-[11px] font-bold whitespace-nowrap shrink-0">
              {lang === "ar" ? "ساعة السعادة ×2" : "2× Happy Hour"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <LanguageToggle />
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold whitespace-nowrap shrink-0 ${
              online
                ? "bg-emerald-50 text-emerald-800"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                online ? "bg-emerald-600" : "bg-amber-600"
              }`}
            />
            {online ? t.online : t.offline}
          </span>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-5 pt-4 space-y-4">
        {shop.happyHour && isHappyHourActive(shop.happyHour) && (
          <p className="sm:hidden inline-flex items-center px-3 py-1 rounded-full bg-[#A8532A] text-white text-[12px] font-bold">
            {lang === "ar" ? "ساعة السعادة شغالة ×2" : "2× Happy Hour active"}
          </p>
        )}
        {shop.branches && shop.branches.length >= 2 && (
          <div className="flex items-center gap-2 rounded-[12px] border border-[#EAE4DC] bg-white px-3 py-2">
            <label
              htmlFor="staff-branch-select"
              className="text-[12.5px] font-semibold text-[#57534E] shrink-0"
            >
              {lang === "ar" ? "الفرع:" : "Branch:"}
            </label>
            <select
              id="staff-branch-select"
              value={selectedBranch}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedBranch(next);
                try {
                  window.localStorage.setItem(`seal_staff_branch:${shop.slug}`, next);
                } catch {
                  // Ignore storage errors
                }
              }}
              className="flex-1 bg-transparent text-[13.5px] font-semibold text-[#1C1917] focus:outline-none"
            >
              {shop.branches.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        )}
        {outboxCount > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-[12px] border border-amber-200 bg-amber-50 px-3.5 py-2 text-[12.5px] font-semibold text-amber-900">
            <span>
              {lang === "ar"
                ? `في ${outboxCount} عملية مستنية المزامنة`
                : `${outboxCount} pending offline ${outboxCount === 1 ? "action" : "actions"}`}
            </span>
            <button
              type="button"
              disabled={!online || syncingOutbox}
              onClick={() => void replayOutbox()}
              className="px-3 py-1 rounded-[8px] bg-amber-700 text-white text-[12px] font-semibold disabled:opacity-50 cursor-pointer"
            >
              {syncingOutbox
                ? lang === "ar"
                  ? "جاري…"
                  : "Syncing…"
                : lang === "ar"
                  ? "مزامنة دلوقتي"
                  : "Sync now"}
            </button>
          </div>
        )}
        {!online && (
          <p className="text-[13px] text-amber-800 bg-amber-50 border border-amber-200 rounded-[12px] px-3 py-2">
            {t.offlineNote}
          </p>
        )}

        {scannerError && (
          <p className="text-[13px] text-[#57534E] bg-white border border-[#EAE4DC] rounded-[12px] px-3 py-2">
            {scannerError}
          </p>
        )}

        {/* Search + Scan: on a phone the box takes the whole row and the scan
            button sits under it, so the hint is never cut in half. */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1 min-w-0">
            <svg
              className="w-5 h-5 text-[#57534E] absolute end-4 top-1/2 -translate-y-1/2 pointer-events-none"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              ref={searchInputRef}
              type="tel"
              inputMode="numeric"
              autoFocus
              aria-label={t.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className={`w-full h-[60px] ${query ? "pe-20" : "pe-11"} ps-3.5 rounded-[16px] bg-white border border-[#EAE4DC] text-[20px] text-[#1C1917] placeholder:text-[14px] placeholder:text-[#57534E] tabular-nums focus:outline-2 focus:outline-[#A8532A]`}
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  searchInputRef.current?.focus();
                }}
                aria-label={lang === "ar" ? "مسح البحث" : "Clear search"}
                className="w-11 h-11 absolute end-9 top-1/2 -translate-y-1/2 inline-flex items-center justify-center rounded-full text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setScannerError(null);
              setScannerOpen(true);
            }}
            className="h-[60px] w-full sm:w-auto px-4 rounded-[16px] bg-white border border-[#EAE4DC] text-[14px] font-semibold text-[#1C1917] shrink-0"
          >
            {t.scan}
          </button>
        </div>

        {/* Results */}
        <div className="bg-white rounded-[20px] border border-[#EAE4DC] divide-y divide-[#EAE4DC] overflow-hidden">
          {loading ? (
            <div className="p-4 space-y-3.5" aria-busy="true" aria-label={t.preparing}>
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between gap-3">
                  <div className="space-y-2">
                    <div className="h-3.5 w-28 rounded-full bg-[#EAE4DC] animate-pulse" />
                    <div className="h-3 w-20 rounded-full bg-[#F1EBE3] animate-pulse" />
                  </div>
                  <div className="h-6 w-14 rounded-[12px] bg-[#EAE4DC] animate-pulse" />
                </div>
              ))}
            </div>
          ) : members.length === 0 ? (
            <div className="p-6 text-center space-y-3">
              <p className="text-[15px] text-[#57534E]">
                {t.empty}
              </p>
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="min-h-[48px] px-4 text-[15px] font-semibold text-[#A8532A]"
              >
                {t.addCustomer}
              </button>
            </div>
          ) : (
            sortedMembers.map((m) => {
              const ready = readyOf(m);
              const isQueued = queuedMemberIds.has(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => openMember(m)}
                  className="w-full min-h-[64px] px-4 py-3 flex items-center justify-between text-right hover:bg-[#FBF8F4] transition-colors"
                >
                  <div>
                    <p className="text-[17px] font-medium text-[#1C1917]">
                      {m.name}
                    </p>
                    <p className="text-[13px] text-[#57534E] tabular-nums" dir="ltr">
                      {displayPhone(m)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {isQueued && (
                      <span className="px-2 py-1 rounded-[12px] bg-amber-50 text-amber-800 text-[11px] font-semibold">
                        {t.willSync}
                      </span>
                    )}
                    {ready && (
                      <span className="px-2.5 py-1 rounded-full bg-[#B08A3E]/15 text-[#8A6A2A] text-[11px] font-semibold whitespace-nowrap">
                        {t.rewardReady}
                      </span>
                    )}
                    <span className="px-3 py-1 rounded-[12px] text-[12px] font-semibold tabular-nums bg-[#FBF8F4] text-[#1C1917]">
                      {t.of(countOf(m), targetOf(m))}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Member Bottom Sheet */}
      {selected && (
        <div
          className="fixed inset-0 z-30 bg-black/40 flex items-end justify-center"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="member-sheet-title"
            className="w-full max-w-lg bg-white rounded-t-[24px] p-6 space-y-5"
            style={{ paddingBottom: "calc(16px + env(safe-area-inset-bottom))" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#EAE4DC] mx-auto" />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id="member-sheet-title" className="font-display text-[22px] font-semibold text-[#1C1917]">
                  {selected.name}
                </h2>
                <p className="text-[13px] text-[#57534E] tabular-nums mt-1" dir="ltr">
                  {displayPhone(selected)}
                </p>
                {/* A customer who lost their phone or their wallet pass gets
                    their card at the counter: this is the only place it is
                    handed over, because a phone number typed into the join
                    page is not proof that the number is theirs. */}
                {selected.card_token && (
                  <a
                    href={`/c/${selected.card_token}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block mt-1.5 text-[13px] font-medium underline underline-offset-2"
                    style={{ color: shop.brandColor }}
                  >
                    {t.openCard}
                  </a>
                )}
                <p className="text-[13px] text-[#57534E] mt-1">
                  {readyOf(selected)
                    ? t.rewardLine(rewardNameFor(selected))
                    : t.nextRewardLine(rewardNameFor(selected))}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[15px] font-semibold tabular-nums text-[#57534E]">
                  {t.of(countOf(selected), targetOf(selected))}
                </span>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label={t.close}
                  className="w-11 h-11 flex items-center justify-center rounded-full text-[#57534E] hover:bg-[#FBF8F4] cursor-pointer"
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
            </div>

            {/* The reward on the target, and the gifts along the way. A gift
                is handed over once a cycle and costs nothing; the rung on the
                target ends the cycle and starts the card again from zero, so it
                carries its own hand-over beside the gifts still available. */}
            {(atTarget || openGifts.length > 0) && (
              <div className="space-y-2">
                {atTarget && (
                  <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[#EAE4DC] bg-white px-4 py-2.5">
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[#1C1917] truncate">
                        {rewardNameFor(selected)}
                      </p>
                      <p className="text-[12px] text-[#57534E] tabular-nums">
                        {t.giftTarget(targetOf(selected), giftUnit(selected))}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => requestRedeem()}
                      className="shrink-0 h-[44px] px-4 rounded-[12px] text-[14px] font-semibold disabled:opacity-60 cursor-pointer"
                      style={{ backgroundColor: shop.brandColor, color: onBrand }}
                    >
                      {t.giftGive}
                    </button>
                  </div>
                )}
                {openGifts.map((tier) => {
                  const taken = giftsTaken.includes(tier.at);
                  return (
                    <div
                      key={tier.at}
                      className="flex items-center justify-between gap-3 rounded-[14px] border border-[#EAE4DC] bg-white px-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-[#1C1917] truncate">
                          {tier.label || shop.rewardLabel}
                        </p>
                        <p className="text-[12px] text-[#57534E] tabular-nums">
                          {t.giftAt(tier.at, giftUnit(selected))}
                        </p>
                      </div>
                      {taken ? (
                        <span className="shrink-0 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#57534E]">
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="m4 12.5 5.2 5.2L20 7" />
                          </svg>
                          {t.giftTaken}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            setGiftConfirm({ at: tier.at, label: tier.label })
                          }
                          className="shrink-0 h-[44px] px-4 rounded-[12px] text-[14px] font-semibold disabled:opacity-60 cursor-pointer"
                          style={{ backgroundColor: shop.brandColor, color: onBrand }}
                        >
                          {t.giftGive}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {onPointsCard(selected) ? (
              <div className="space-y-3">
                <div className="rounded-[16px] bg-[#FBF8F4] border border-[#EAE4DC] p-4 space-y-2">
                  <label
                    htmlFor="staff-amount"
                    className="block text-[14px] font-medium text-[#1C1917]"
                  >
                    {t.amountLabel}
                  </label>
                  <input
                    id="staff-amount"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    dir="ltr"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={t.amountPlaceholder}
                    className="w-full h-[52px] px-4 rounded-[14px] border border-[#EAE4DC] bg-white text-[18px] tabular-nums focus:outline-2 focus:outline-[#A8532A]"
                  />
                  <div className="flex flex-wrap gap-2 pt-1" role="group" aria-label={lang === "ar" ? "مبالغ سريعة" : "Quick amounts"}>
                    {[50, 100, 150, 250].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmount(String(preset))}
                        className={`flex-1 min-w-[60px] h-[44px] rounded-[12px] border text-[13px] font-semibold tabular-nums transition-colors cursor-pointer ${
                          amount === String(preset)
                            ? "border-[#1C1917] bg-[#1C1917] text-white"
                            : "border-[#EAE4DC] bg-white text-[#1C1917] hover:bg-[#F3EFEA]"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <p className="text-[13px] text-[#57534E]" role="status">
                    {t.willEarn(pointsForAmount(Number(amount) || 0, shop.egpPerPoint))}
                  </p>
                </div>
              </div>
            ) : (
              <StampGrid
                stamps={clampStamps(selected.stamps, shop.rewardTarget)}
                target={shop.rewardTarget}
                brandColor={shop.brandColor}
                size="sheet"
                lightBg
                shape={shop.stampShape}
                lang={lang}
              />
            )}

            {giftPending ? (
              <div className="space-y-3 pt-2">
                <p className="text-[16px] font-semibold text-[#1C1917]">
                  {t.giftConfirmTitle}
                </p>
                <p className="text-[14px] text-[#57534E] leading-relaxed">
                  {t.giftConfirmBody(
                    giftPending.label || shop.rewardLabel,
                    selected.name
                  )}
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleGift()}
                    className="flex-1 h-[56px] rounded-[16px] text-[17px] font-semibold disabled:opacity-60 cursor-pointer"
                    style={{ backgroundColor: shop.brandColor, color: onBrand }}
                  >
                    {t.yesGift}
                  </button>
                  <button
                    type="button"
                    onClick={() => setGiftConfirm(null)}
                    className="flex-1 h-[56px] rounded-[16px] border border-[#EAE4DC] text-[17px] font-semibold text-[#1C1917]"
                  >
                    {t.no}
                  </button>
                </div>
              </div>
            ) : redeemConfirm ? (
              <div className="space-y-3 pt-2">
                <p className="text-[16px] font-semibold text-[#1C1917]">
                  {t.confirmRedeem}
                </p>
                <p className="text-[14px] text-[#57534E] leading-relaxed">
                  {t.confirmBody(
                    rewardNameFor(selected),
                    selected.name,
                    targetOf(selected),
                    // A points card starts again from zero, so there is no
                    // remainder to report; a stamp card keeps the overshoot.
                    onPointsCard(selected)
                      ? 0
                      : Math.max(0, countOf(selected) - targetOf(selected))
                  )}
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleRedeem()}
                    className="flex-1 h-[56px] rounded-[16px] text-[17px] font-semibold disabled:opacity-60 cursor-pointer"
                    style={{ backgroundColor: shop.brandColor, color: onBrand }}
                  >
                    {t.yesRedeem}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRedeemConfirm(false)}
                    className="flex-1 h-[56px] rounded-[16px] border border-[#EAE4DC] text-[17px] font-semibold text-[#1C1917]"
                  >
                    {t.no}
                  </button>
                </div>
              </div>
            ) : onPointsCard(selected) ? (
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  disabled={
                    busy ||
                    pointsForAmount(Number(amount) || 0, shop.egpPerPoint) < 1
                  }
                  onClick={() => void handleAddPoints()}
                  className="w-full h-[56px] rounded-[16px] text-[17px] font-semibold disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
                  style={{ backgroundColor: shop.brandColor, color: onBrand }}
                >
                  {busy && (
                    <span
                      aria-hidden="true"
                      className="w-4 h-4 rounded-full border-2 border-current/40 border-t-current animate-spin"
                    />
                  )}
                  {busy && busyKind === "redeem"
                    ? t.redeeming
                    : busy
                      ? t.adding
                      : t.addPoints}
                </button>
              </div>
            ) : readyOf(selected) ? null : (
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleStamp()}
                  className="w-full h-[56px] rounded-[16px] text-[17px] font-semibold disabled:opacity-60 cursor-pointer"
                  style={{ backgroundColor: shop.brandColor, color: onBrand }}
                >
                  {t.addStamp}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Scanner Sheet */}
      {scannerOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 flex items-end justify-center"
          onClick={() => setScannerOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="scanner-sheet-title"
            className="w-full max-w-lg bg-white rounded-t-[24px] p-6 space-y-4"
            style={{ paddingBottom: "calc(16px + env(safe-area-inset-bottom))" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 id="scanner-sheet-title" className="font-display text-[18px] font-semibold text-[#1C1917]">
                {t.scan}
              </h2>
              <button
                type="button"
                onClick={() => setScannerOpen(false)}
                aria-label={t.close}
                className="w-11 h-11 flex items-center justify-center rounded-full text-[#57534E] hover:bg-[#FBF8F4] cursor-pointer"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <div className="relative w-full aspect-square rounded-[16px] bg-black overflow-hidden">
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                playsInline
                muted
              />
              {/* Subtle viewfinder reticle matching the center ROI crop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div className="relative w-[62%] h-[62%]">
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-white rounded-tl-[10px]" />
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-white rounded-tr-[10px]" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-white rounded-bl-[10px]" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-white rounded-br-[10px]" />
                </div>
              </div>
              {(() => {
                const zoomStops = zoomRange
                  ? [1, 1.5, 2].filter(
                      (z) => z >= zoomRange.min - 0.01 && z <= zoomRange.max + 0.01
                    )
                  : [];
                const showZoom = zoomStops.length > 1;
                if (!showZoom && !torchSupported) return null;
                return (
                  <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2 px-3">
                    {showZoom && (
                      <div
                        dir="ltr"
                        className="inline-flex items-center gap-0.5 rounded-full bg-black/60 backdrop-blur-sm p-1"
                      >
                        {zoomStops.map((z) => {
                          const active = Math.abs(zoomLevel - z) < 0.2;
                          return (
                            <button
                              key={z}
                              type="button"
                              aria-pressed={active}
                              onClick={() => void handleZoomSelect(z)}
                              className={`min-h-[32px] px-2.5 rounded-full text-[12px] font-semibold tabular-nums transition-colors cursor-pointer ${
                                active
                                  ? "bg-white text-[#1C1917]"
                                  : "text-white/90 hover:text-white"
                              }`}
                            >
                              {z}×
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {torchSupported && (
                      <button
                        type="button"
                        aria-pressed={torchOn}
                        onClick={() => void handleTorchToggle()}
                        className={`min-h-[40px] px-3.5 rounded-full text-[12.5px] font-semibold backdrop-blur-sm transition-colors cursor-pointer ${
                          torchOn
                            ? "bg-white text-[#1C1917]"
                            : "bg-black/60 text-white hover:bg-black/75"
                        }`}
                      >
                        {t.flashLabel}
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
            <p className="text-[12.5px] text-center text-[#57534E]">
              {t.scanHint}
            </p>
            {scannerError && (
              <p
                role="alert"
                className="text-[13px] text-[#C0362C] bg-red-50 border border-red-200 rounded-[12px] px-3 py-2 text-center"
              >
                {scannerError}
              </p>
            )}
            <label className="w-full h-[52px] rounded-[16px] border border-[#EAE4DC] flex items-center justify-center text-[15px] font-medium text-[#1C1917] cursor-pointer">
              {t.photoCard}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFallbackPhoto}
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}

      {/* Add Member Sheet */}
      {addOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 flex items-end justify-center"
          onClick={() => {
            setAddOpen(false);
            setAddErrors({});
          }}
        >
          <form
            noValidate
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-member-title"
            onSubmit={handleAddMember}
            className="w-full max-w-lg bg-white rounded-t-[24px] p-6 space-y-4"
            style={{ paddingBottom: "calc(16px + env(safe-area-inset-bottom))" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 id="add-member-title" className="font-display text-[20px] font-semibold text-[#1C1917]">
                {t.addCustomer}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setAddOpen(false);
                  setAddErrors({});
                }}
                aria-label={t.close}
                className="w-11 h-11 flex items-center justify-center rounded-full text-[#57534E] hover:bg-[#FBF8F4] cursor-pointer"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <div>
              <label htmlFor="add-member-name" className="block text-[13px] font-medium text-[#1C1917] mb-1">
                {t.namePlaceholder}
              </label>
              <input
                id="add-member-name"
                type="text"
                required
                placeholder={t.namePlaceholder}
                value={newName}
                aria-invalid={addErrors.name ? true : undefined}
                aria-describedby={addErrors.name ? "add-member-name-error" : undefined}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (addErrors.name) setAddErrors((p) => ({ ...p, name: undefined }));
                }}
                className={`w-full h-[52px] px-4 rounded-[16px] border bg-[#FBF8F4] text-[16px] ${
                  addErrors.name ? "border-[#C0362C]" : "border-[#EAE4DC]"
                }`}
              />
              {addErrors.name && (
                <p id="add-member-name-error" className="mt-1 text-[13px] font-medium text-[#C0362C]" role="alert">
                  {addErrors.name}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="add-member-phone" className="block text-[13px] font-medium text-[#1C1917] mb-1">
                {lang === "ar" ? "رقم الموبايل" : "Mobile number"}
              </label>
              <input
                id="add-member-phone"
                type="tel"
                inputMode="numeric"
                required
                dir="ltr"
                placeholder="01012345678"
                value={newPhone}
                aria-invalid={addErrors.phone ? true : undefined}
                aria-describedby={addErrors.phone ? "add-member-phone-error" : undefined}
                onChange={(e) => {
                  setNewPhone(e.target.value);
                  if (addErrors.phone) setAddErrors((p) => ({ ...p, phone: undefined }));
                }}
                className={`w-full h-[52px] px-4 rounded-[16px] border bg-[#FBF8F4] text-[16px] tabular-nums ${
                  addErrors.phone ? "border-[#C0362C]" : "border-[#EAE4DC]"
                } ${lang === "ar" ? "text-right" : "text-left"}`}
              />
              {addErrors.phone && (
                <p id="add-member-phone-error" className="mt-1 text-[13px] font-medium text-[#C0362C]" role="alert">
                  {addErrors.phone}
                </p>
              )}
            </div>
            {addErrors.form && (
              <p className="text-[13px] font-medium text-[#C0362C]" role="alert">
                {addErrors.form}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full h-[56px] rounded-[16px] text-[17px] font-semibold cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: shop.brandColor, color: onBrand }}
            >
              {t.save}
            </button>
          </form>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-40 px-5 py-3 rounded-full text-white text-[15px] font-semibold shadow-lg ${
            toastTone === "error" ? "bg-[#C0362C]" : "bg-[#1C1917]"
          }`}
        >
          {toast}
        </div>
      )}

      <Celebration active={goalBurst} />

      {/* 30-second undo after a redemption */}
      {undoState && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-32px)] max-w-sm bg-white border border-[#EAE4DC] rounded-[16px] px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
          <span className="text-[13px] text-[#1C1917]">
            {t.redeemedFor(undoState.memberName)}
          </span>
          <button
            type="button"
            onClick={() => void handleUndo()}
            className="h-11 px-3.5 rounded-[10px] bg-[#1C1917] text-white text-[13px] font-semibold shrink-0 cursor-pointer"
          >
            {t.undoIn(undoState.secondsLeft)}
          </button>
        </div>
      )}
    </main>
  );
}
