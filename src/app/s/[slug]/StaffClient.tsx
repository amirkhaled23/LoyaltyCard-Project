"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import jsQR from "jsqr";
import { StampGrid } from "@/components/StampGrid";
import { LanguageToggle, useLanguage, type Language } from "@/lib/i18n";
import { Celebration } from "@/components/Celebration";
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
    close: string;
    confirmRedeem: string;
    confirmBody: (reward: string, name: string) => string;
    yesRedeem: string;
    no: string;
    useReward: string;
    addStamp: string;
    photoCard: string;
    namePlaceholder: string;
    save: string;
    stampedFor: (name: string) => string;
    undoIn: (sec: number) => string;
    redeemedFor: (name: string) => string;
    stampSaved: (n: number, target: number) => string;
    stampFailed: string;
    done: (n: number, target: number) => string;
    netDropped: (n: number, target: number) => string;
    undoStampFailed: string;
    stampUndone: (n: number, target: number) => string;
    redeemFailed: string;
    rewardNotReady: string;
    undoRedeemFailed: string;
    rewardUndone: (n: number, target: number) => string;
    cameraFailed: string;
    goalToast: string;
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
    searchPlaceholder: "Last 4 digits of the mobile",
    scan: "Scan card",
    preparing: "Loading customers",
    empty: "No customer with those digits",
    addCustomer: "Add a new customer",
    willSync: "Will sync when back online",
    rewardReady: "Reward ready",
    of: (n, target) => `${n} of ${target}`,
    rewardLine: (label) => `Reward: ${label}`,
    close: "Close",
    confirmRedeem: "Confirm redemption",
    confirmBody: (reward, name) =>
      `Redeem “${reward}” for ${name}? The card resets to zero.`,
    yesRedeem: "Yes, redeem",
    no: "No",
    useReward: "Use reward",
    addStamp: "+ Stamp",
    photoCard: "Take a photo of the card",
    namePlaceholder: "Name",
    save: "Save",
    stampedFor: (name) => `Stamped ${name}`,
    undoIn: (sec) => `Undo (${sec})`,
    redeemedFor: (name) => `Redeemed a reward for ${name}`,
    stampSaved: (n, target) => `Saved — ${n} of ${target}. It counts when the connection returns`,
    stampFailed: "Couldn't record the stamp — try again",
    done: (n, target) => `Done — ${n} of ${target}`,
    netDropped: (n, target) => `Connection dropped — ${n} of ${target} will count when it returns`,
    undoStampFailed: "Couldn't undo the stamp",
    stampUndone: (n, target) => `Stamp undone — ${n} of ${target}`,
    redeemFailed: "Couldn't redeem the reward — try again",
    rewardNotReady: "This card has no reward ready",
    undoRedeemFailed: "Couldn't undo the redemption",
    rewardUndone: (n, target) => `Redemption undone — ${n} of ${target}`,
    cameraFailed: "The camera isn't working — type the last 4 digits.",
    goalToast: "Reward ready — hand it over when they ask",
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
    searchPlaceholder: "آخر ٤ أرقام من الموبايل",
    scan: "امسح الكارت",
    preparing: "بنجهز الزباين",
    empty: "مفيش زبون بالأرقام دي",
    addCustomer: "ضيف زبون جديد",
    willSync: "هيتحسب لما النت يرجع",
    rewardReady: "مكافأة جاهزة",
    of: (n, target) => `${n} من ${target}`,
    rewardLine: (label) => `المكافأة: ${label}`,
    close: "إغلاق",
    confirmRedeem: "تأكيد صرف المكافأة",
    confirmBody: (reward, name) =>
      `هتصرف «${reward}» لـ ${name} وهيرجع الكارت صفر. متأكد؟`,
    yesRedeem: "أيوة، اصرف",
    no: "لأ",
    useReward: "استخدم المكافأة",
    addStamp: "+ ستامب",
    photoCard: "صوّر الكارت بالكاميرا",
    namePlaceholder: "اسمك",
    save: "حفظ",
    stampedFor: (name) => `ختم لـ ${name}`,
    undoIn: (sec) => `تراجع (${sec})`,
    redeemedFor: (name) => `صرفت مكافأة ${name}`,
    stampSaved: (n, target) => `اتحفظ — ${n} من ${target} وهيتحسب لما النت يرجع`,
    stampFailed: "مقدرناش نسجّل الستامب — جرّب تاني",
    done: (n, target) => `تم — ${n} من ${target}`,
    netDropped: (n, target) => `النت قطع — ${n} من ${target} هيتحسب لما يرجع`,
    undoStampFailed: "مقدرناش نرجّع الستامب",
    stampUndone: (n, target) => `رجّعنا الستامب — ${n} من ${target}`,
    redeemFailed: "مقدرناش نصرف المكافأة — جرّب تاني",
    rewardNotReady: "المكافأة مش جاهزة على الكارت ده",
    undoRedeemFailed: "مقدرناش نرجّع المكافأة",
    rewardUndone: (n, target) => `رجّعنا المكافأة — ${n} من ${target}`,
    cameraFailed: "الكاميرا مش شغالة — اكتب آخر ٤ أرقام.",
    goalToast: "مكافأة جاهزة — سلّمها للزبون",
  },
};

interface ShopInfo {
  id: string;
  name: string;
  slug: string;
  brandColor: string;
  rewardTarget: number;
  rewardLabel: string;
}

export function StaffClient({
  shop,
  initialAuthenticated,
}: {
  shop: ShopInfo;
  initialAuthenticated: boolean;
}) {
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
  const [selected, setSelected] = useState<CachedMember | null>(null);
  const [busy, setBusy] = useState(false);
  const [redeemConfirm, setRedeemConfirm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [goalBurst, setGoalBurst] = useState(false);
  const [stampUndo, setStampUndo] = useState<{
    memberId: string;
    memberName: string;
    key: string;
    secondsLeft: number;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [toastTone, setToastTone] = useState<"ok" | "error">("ok");
  const [undoState, setUndoState] = useState<{
    memberId: string;
    memberName: string;
    key: string;
    secondsLeft: number;
  } | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");

  const searchInputRef = useRef<HTMLInputElement>(null);
  const pinInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scanFailCount = useRef(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Register Service Worker under /s/
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/s/" })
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

  const refreshOutboxBadges = useCallback(async () => {
    try {
      const items = await getOutbox();
      setQueuedMemberIds(new Set(items.map((i) => i.memberId)));
    } catch {
      // Ignore IDB errors
    }
  }, []);

  const syncMembers = useCallback(async () => {
    try {
      const res = await fetch("/api/staff/search?sync=1");
      if (res.ok) {
        const data = (await res.json()) as { members: CachedMember[] };
        await saveMembersCache(data.members);
        if (!query) {
          setMembers(data.members.slice(0, 8));
        }
      }
    } catch {
      // Offline: load from cache
      const cached = await getMembersCache();
      if (!query) {
        setMembers(cached.slice(0, 8));
      }
    }
  }, [query]);

  const replayOutbox = useCallback(async () => {
    if (!navigator.onLine) return;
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
          }),
        });
        if (res.ok || res.status === 400 || res.status === 404) {
          await removeFromOutbox(item.id);
        } else {
          break;
        }
      }
      await refreshOutboxBadges();
      await syncMembers();
    } catch {
      // Will retry on next interval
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
        const filtered = clean
          ? cached
              .filter((m) => {
                const mDigits = (m.phone || m.phone_last4)
                  .replace(/\D/g, "")
                  .replace(/^20/, "")
                  .replace(/^0+/, "");
                return mDigits.includes(clean);
              })
              .slice(0, 8)
          : cached.slice(0, 8);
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
            const data = (await res.json()) as { members: CachedMember[] };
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
  }, [query, authenticated]);

  function showToast(msg: string, tone: "ok" | "error" = "ok") {
    setToast(msg);
    setToastTone(tone);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(
      () => setToast(null),
      tone === "error" ? 4000 : 2000
    );
  }

  // Countdown for the 5-second undo window after a stamp
  useEffect(() => {
    if (!stampUndo) return;
    if (stampUndo.secondsLeft <= 0) {
      setStampUndo(null);
      return;
    }
    const id = setTimeout(() => {
      setStampUndo((prev) =>
        prev ? { ...prev, secondsLeft: prev.secondsLeft - 1 } : prev
      );
    }, 1000);
    return () => clearTimeout(id);
  }, [stampUndo]);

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
      });
      await refreshOutboxBadges();
      showToast(
        t.stampSaved(optimistic, shop.rewardTarget)
      );
      setBusy(false);
      return;
    }

    try {
      let res = await fetch("/api/staff/stamp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: target.id,
          idempotencyKey: uuid,
        }),
      });

      if (!res.ok) {
        rollback(t.stampFailed);
        return;
      }

      type StampResult = {
        stamps: number;
        reward_target: number;
        needs_confirm: boolean;
      };
      let data = (await res.json()) as StampResult;

      // A second stamp inside the 60-second guard used to stop the counter and
      // ask a question. It now goes through straight away and stays undoable
      // for five seconds, which is faster at a busy counter.
      if (data.needs_confirm) {
        res = await fetch("/api/staff/stamp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            memberId: target.id,
            idempotencyKey: `${uuid}:confirm`,
          }),
        });
        if (!res.ok) {
          rollback(t.stampFailed);
          return;
        }
        data = (await res.json()) as StampResult;
      }

      setMembers((prev) =>
        prev.map((m) => (m.id === target.id ? { ...m, stamps: data.stamps } : m))
      );
      setStampUndo({
        memberId: target.id,
        memberName: target.name,
        key: uuid,
        secondsLeft: 5,
      });
      if (data.stamps >= data.reward_target && before < data.reward_target) {
        // The real moment: this stamp completed the card.
        setGoalBurst(true);
        setTimeout(() => setGoalBurst(false), 2000);
        showToast(t.goalToast);
      } else {
        showToast(t.done(data.stamps, data.reward_target));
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
      });
      await refreshOutboxBadges();
      showToast(
        t.netDropped(optimistic, shop.rewardTarget)
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleStampUndo() {
    if (!stampUndo) return;
    const state = stampUndo;
    setStampUndo(null);
    try {
      const res = await fetch("/api/staff/stamp/undo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: state.memberId,
          idempotencyKey: state.key,
        }),
      });
      const data = (await res.json()) as { stamps?: number; error?: string };
      if (!res.ok || typeof data.stamps !== "number") {
        showToast(lang === "en" ? t.undoStampFailed : data.error || t.undoStampFailed, "error");
        return;
      }
      const restored = data.stamps;
      setMembers((prev) =>
        prev.map((m) => (m.id === state.memberId ? { ...m, stamps: restored } : m))
      );
      showToast(t.stampUndone(restored, shop.rewardTarget));
    } catch {
      showToast(t.network, "error");
    }
  }

  function requestRedeem() {
    if (!selected || busy) return;
    setRedeemConfirm(true);
  }

  async function handleRedeem() {
    if (!selected || busy) return;
    const target = selected;
    const uuid = crypto.randomUUID();
    setBusy(true);
    setRedeemConfirm(false);

    try {
      const res = await fetch("/api/staff/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: target.id,
          idempotencyKey: uuid,
        }),
      });
      if (!res.ok) {
        showToast(t.redeemFailed, "error");
        return;
      }
      const data = (await res.json()) as {
        stamps: number;
        reward_target: number;
        applied?: boolean;
      };
      if (data.applied === false) {
        showToast(t.rewardNotReady, "error");
        return;
      }
      setMembers((prev) =>
        prev.map((m) => (m.id === target.id ? { ...m, stamps: data.stamps } : m))
      );
      setSelected(null);
      setQuery("");
      setUndoState({
        memberId: target.id,
        memberName: target.name,
        key: uuid,
        secondsLeft: 30,
      });
      showToast(t.done(data.stamps, data.reward_target));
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
      const data = (await res.json()) as { stamps?: number; error?: string };
      if (!res.ok || typeof data.stamps !== "number") {
        showToast(lang === "en" ? t.undoRedeemFailed : data.error || t.undoRedeemFailed, "error");
        return;
      }
      const restored = data.stamps;
      setMembers((prev) =>
        prev.map((m) => (m.id === state.memberId ? { ...m, stamps: restored } : m))
      );
      showToast(t.rewardUndone(restored, shop.rewardTarget));
    } catch {
      showToast(t.network, "error");
    }
  }

  async function handleTokenLookup(raw: string) {
    const match = raw.match(/\/c\/([A-Za-z0-9_-]+)/);
    const token = match ? match[1] : raw.trim();
    if (!token) return;

    try {
      const res = await fetch(
        `/api/staff/search?token=${encodeURIComponent(token)}`
      );
      if (res.ok) {
        const data = (await res.json()) as { members: CachedMember[] };
        if (data.members.length > 0) {
          setScannerOpen(false);
          setSelected(data.members[0]);
          return;
        }
      }
    } catch {
      // Fall through to failure
    }
    scanFailCount.current += 1;
    if (scanFailCount.current >= 2) {
      setScannerOpen(false);
      setScannerError(t.cameraFailed);
      searchInputRef.current?.focus();
    }
  }

  // Camera scanner effect
  useEffect(() => {
    if (!scannerOpen) return;
    let stream: MediaStream | null = null;
    let rafId = 0;
    let active = true;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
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

        if (BarcodeDetectorCtor && videoRef.current) {
          const detector = new BarcodeDetectorCtor({ formats: ["qr_code"] });
          const tick = async () => {
            if (!active || !videoRef.current) return;
            try {
              const codes = await detector.detect(videoRef.current);
              if (codes.length > 0 && codes[0].rawValue) {
                void handleTokenLookup(codes[0].rawValue);
                return;
              }
            } catch {
              // Ignore frame error
            }
            rafId = requestAnimationFrame(() => void tick());
          };
          rafId = requestAnimationFrame(() => void tick());
        } else if (videoRef.current) {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          const tickJsQr = () => {
            if (!active || !videoRef.current || !ctx) return;
            const v = videoRef.current;
            if (v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
              const scale = Math.min(1, 480 / v.videoWidth);
              canvas.width = Math.round(v.videoWidth * scale);
              canvas.height = Math.round(v.videoHeight * scale);
              ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = jsQR(imageData.data, imageData.width, imageData.height);
              if (code?.data) {
                void handleTokenLookup(code.data);
                return;
              }
            }
            rafId = requestAnimationFrame(tickJsQr);
          };
          rafId = requestAnimationFrame(tickJsQr);
        }
      } catch {
        setScannerOpen(false);
        setScannerError(t.cameraFailed);
        searchInputRef.current?.focus();
      }
    };

    void startCamera();
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scannerOpen]);

  function handleFallbackPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      if (code?.data) {
        void handleTokenLookup(code.data);
      } else {
        setScannerOpen(false);
        setScannerError(t.cameraFailed);
        searchInputRef.current?.focus();
      }
    };
    img.src = URL.createObjectURL(file);
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/staff/member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), phone: newPhone.trim() }),
      });
      if (res.ok) {
        const data = (await res.json()) as { member: CachedMember };
        setAddOpen(false);
        setNewName("");
        setNewPhone("");
        setMembers((prev) => [data.member, ...prev.filter((m) => m.id !== data.member.id)]);
        setSelected(data.member);
        void syncMembers();
      }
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
            className="w-full h-[56px] rounded-[16px] text-white text-[17px] font-semibold"
            style={{ backgroundColor: shop.brandColor }}
          >
            {pinLoading ? t.loading : t.signIn}
          </button>

          <a
            href="/app"
            className="block w-full text-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] pt-1"
          >
            {t.dashboard}
          </a>
        </form>
      </main>
    );
  }

  const sortedMembers = [...members].sort((a, b) => {
    const aReady = a.stamps >= shop.rewardTarget ? 1 : 0;
    const bReady = b.stamps >= shop.rewardTarget ? 1 : 0;
    return bReady - aReady;
  });

  return (
    <main className="min-h-dvh bg-[#FBF8F4] pb-24">
      {/* Top bar */}
      <header className="sticky top-0 z-10 bg-[#FBF8F4]/95 border-b border-[#EAE4DC] px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <a
            href="/app"
            className="h-9 px-3 inline-flex items-center rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
          >
            {t.dashboard}
          </a>
          <span className="font-semibold text-[16px] text-[#1C1917]">
            {shop.name}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <LanguageToggle />
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold ${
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

        {/* Search + Scan */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <svg
              className="w-5 h-5 text-[#57534E] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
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
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full h-[60px] pr-12 pl-4 rounded-[16px] bg-white border border-[#EAE4DC] text-[20px] text-[#1C1917] placeholder:text-[16px] placeholder:text-[#57534E] tabular-nums focus:outline-2 focus:outline-[#A8532A]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setScannerError(null);
              setScannerOpen(true);
            }}
            className="h-[60px] px-4 rounded-[16px] bg-white border border-[#EAE4DC] text-[14px] font-semibold text-[#1C1917] shrink-0"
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
              const ready = m.stamps >= shop.rewardTarget;
              const isQueued = queuedMemberIds.has(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setRedeemConfirm(false);
                    setSelected(m);
                  }}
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
                      {t.of(m.stamps, shop.rewardTarget)}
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
            className="w-full max-w-lg bg-white rounded-t-[24px] p-6 space-y-5"
            style={{ paddingBottom: "calc(16px + env(safe-area-inset-bottom))" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#EAE4DC] mx-auto" />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-[22px] font-semibold text-[#1C1917]">
                  {selected.name}
                </h2>
                <p className="text-[13px] text-[#57534E] tabular-nums mt-1" dir="ltr">
                  {displayPhone(selected)}
                </p>
                <p className="text-[13px] text-[#57534E] mt-1">
                  {t.rewardLine(shop.rewardLabel)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[15px] font-semibold tabular-nums text-[#57534E]">
                  {t.of(selected.stamps, shop.rewardTarget)}
                </span>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label={t.close}
                  className="w-8 h-8 flex items-center justify-center rounded-full text-[#78716C] hover:bg-[#FBF8F4]"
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

            <StampGrid
              stamps={selected.stamps}
              target={shop.rewardTarget}
              brandColor={shop.brandColor}
              size="sheet"
              lightBg
            />

            {redeemConfirm ? (
              <div className="space-y-3 pt-2">
                <p className="text-[16px] font-semibold text-[#1C1917]">
                  {t.confirmRedeem}
                </p>
                <p className="text-[14px] text-[#57534E] leading-relaxed">
                  {t.confirmBody(shop.rewardLabel, selected.name)}
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleRedeem()}
                    className="flex-1 h-[56px] rounded-[16px] text-white text-[17px] font-semibold disabled:opacity-60"
                    style={{ backgroundColor: shop.brandColor }}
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
            ) : (
              selected.stamps >= shop.rewardTarget ? (
                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => requestRedeem()}
                    className="w-full h-[56px] rounded-[16px] text-white text-[17px] font-semibold disabled:opacity-60"
                    style={{ backgroundColor: shop.brandColor }}
                  >
                    {t.useReward}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleStamp()}
                    className="w-full h-[56px] rounded-[16px] border border-[#EAE4DC] text-[17px] font-semibold text-[#1C1917] disabled:opacity-60"
                  >
                    {t.addStamp}
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleStamp()}
                    className="w-full h-[56px] rounded-[16px] text-white text-[17px] font-semibold disabled:opacity-60"
                    style={{ backgroundColor: shop.brandColor }}
                  >
                    {t.addStamp}
                  </button>
                </div>
              )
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
            className="w-full max-w-lg bg-white rounded-t-[24px] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#EAE4DC] mx-auto" />
            <video
              ref={videoRef}
              className="w-full aspect-square rounded-[16px] bg-black object-cover"
              playsInline
              muted
            />
            <label className="block w-full h-[52px] rounded-[16px] border border-[#EAE4DC] flex items-center justify-center text-[15px] font-medium text-[#1C1917] cursor-pointer">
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
          onClick={() => setAddOpen(false)}
        >
          <form
            onSubmit={handleAddMember}
            className="w-full max-w-lg bg-white rounded-t-[24px] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#EAE4DC] mx-auto" />
            <h2 className="font-display text-[20px] font-semibold text-[#1C1917]">
              {t.addCustomer}
            </h2>
            <input
              type="text"
              required
              placeholder={t.namePlaceholder}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] text-[16px]"
            />
            <input
              type="tel"
              inputMode="numeric"
              required
              dir="ltr"
              placeholder="01012345678"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              className="w-full h-[52px] px-4 rounded-[16px] border border-[#EAE4DC] bg-[#FBF8F4] text-[16px] text-right tabular-nums"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full h-[56px] rounded-[16px] text-white text-[17px] font-semibold"
              style={{ backgroundColor: shop.brandColor }}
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

      {/* 5-second undo after a stamp */}
      {stampUndo && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-32px)] max-w-sm bg-white border border-[#EAE4DC] rounded-[16px] px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
          <span className="text-[13px] text-[#1C1917]">
            {t.stampedFor(stampUndo.memberName)}
          </span>
          <button
            type="button"
            onClick={() => void handleStampUndo()}
            className="h-9 px-3 rounded-[10px] bg-[#1C1917] text-white text-[13px] font-semibold shrink-0"
          >
            {t.undoIn(stampUndo.secondsLeft)}
          </button>
        </div>
      )}

      {/* 30-second undo after a redemption */}
      {undoState && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-32px)] max-w-sm bg-white border border-[#EAE4DC] rounded-[16px] px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
          <span className="text-[13px] text-[#1C1917]">
            {t.redeemedFor(undoState.memberName)}
          </span>
          <button
            type="button"
            onClick={() => void handleUndo()}
            className="h-9 px-3 rounded-[10px] bg-[#1C1917] text-white text-[13px] font-semibold shrink-0"
          >
            {t.undoIn(undoState.secondsLeft)}
          </button>
        </div>
      )}
    </main>
  );
}
