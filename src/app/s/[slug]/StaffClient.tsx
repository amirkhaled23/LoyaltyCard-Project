"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import jsQR from "jsqr";
import { StampGrid } from "@/components/StampGrid";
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
      setPinError("اللينك ده مش فيه كود محل — افتح لينك صفحة الموظف الصح");
      pinInputRef.current?.focus();
      return;
    }

    if (!pin.trim()) {
      setPinError("اكتب كود المحل");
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
        setPinError(data.error || "كود الموظف غلط");
        setPinLoading(false);
        return;
      }
      setAuthenticated(true);
    } catch {
      setPinError("النت فيه مشكلة، جرّب تاني");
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
        `اتحفظ — ${optimistic} من ${shop.rewardTarget} وهيتحسب لما النت يرجع`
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
        rollback("مقدرناش نسجّل الستامب — جرّب تاني");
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
          rollback("مقدرناش نسجّل الستامب — جرّب تاني");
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
      showToast(`تم — ${data.stamps} من ${data.reward_target}`);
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
        `النت قطع — ${optimistic} من ${shop.rewardTarget} هيتحسب لما يرجع`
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
        showToast(data.error || "مقدرناش نرجّع الستامب", "error");
        return;
      }
      const restored = data.stamps;
      setMembers((prev) =>
        prev.map((m) => (m.id === state.memberId ? { ...m, stamps: restored } : m))
      );
      showToast(`رجّعنا الستامب — ${restored} من ${shop.rewardTarget}`);
    } catch {
      showToast("النت فيه مشكلة — جرّب تاني", "error");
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
        showToast("مقدرناش نصرف المكافأة — جرّب تاني", "error");
        return;
      }
      const data = (await res.json()) as {
        stamps: number;
        reward_target: number;
        applied?: boolean;
      };
      if (data.applied === false) {
        showToast("المكافأة مش جاهزة على الكارت ده", "error");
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
      showToast(`تم — ${data.stamps} من ${data.reward_target}`);
      searchInputRef.current?.focus();
    } catch {
      showToast("النت فيه مشكلة — جرّب تاني", "error");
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
        showToast(data.error || "مقدرناش نرجّع المكافأة", "error");
        return;
      }
      const restored = data.stamps;
      setMembers((prev) =>
        prev.map((m) => (m.id === state.memberId ? { ...m, stamps: restored } : m))
      );
      showToast(`رجّعنا المكافأة — ${restored} من ${shop.rewardTarget}`);
    } catch {
      showToast("النت فيه مشكلة — جرّب تاني", "error");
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
      setScannerError("الكاميرا مش شغالة — اكتب آخر ٤ أرقام.");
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
        setScannerError("الكاميرا مش شغالة — اكتب آخر ٤ أرقام.");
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
        setScannerError("الكاميرا مش شغالة — اكتب آخر ٤ أرقام.");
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
              صفحة الموظف
            </h1>
          </div>

          <div>
            <label
              htmlFor="staff-pin"
              className="block text-[14px] font-medium text-[#1C1917] mb-1.5"
            >
              كود المحل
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
            {pinLoading ? "لحظة..." : "دخول"}
          </button>

          <a
            href="/app"
            className="block w-full text-center text-[14px] font-medium text-[#57534E] hover:text-[#1C1917] pt-1"
          >
            ← Back to Dashboard / رجوع للوحة التحكم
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
            لوحة التحكم
          </a>
          <span className="font-semibold text-[16px] text-[#1C1917]">
            {shop.name}
          </span>
        </div>
        <div className="flex items-center gap-3">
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
            {online ? "متصل" : "من غير نت"}
          </span>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-5 pt-4 space-y-4">
        {!online && (
          <p className="text-[13px] text-amber-800 bg-amber-50 border border-amber-200 rounded-[12px] px-3 py-2">
            النت واقف. الستامبس بتتحسب وتترفع لوحدها.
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
              placeholder="آخر ٤ أرقام من الموبايل"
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
            امسح الكارت
          </button>
        </div>

        {/* Results */}
        <div className="bg-white rounded-[20px] border border-[#EAE4DC] divide-y divide-[#EAE4DC] overflow-hidden">
          {loading ? (
            <div className="p-4 space-y-3.5" aria-busy="true" aria-label="بنجهز الزباين">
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
                مفيش زبون بالأرقام دي
              </p>
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="min-h-[48px] px-4 text-[15px] font-semibold text-[#A8532A]"
              >
                ضيف زبون جديد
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
                        هيتحسب لما النت يرجع
                      </span>
                    )}
                    {ready && (
                      <span className="px-2.5 py-1 rounded-full bg-[#B08A3E]/15 text-[#8A6A2A] text-[11px] font-semibold whitespace-nowrap">
                        مكافأة جاهزة
                      </span>
                    )}
                    <span className="px-3 py-1 rounded-[12px] text-[12px] font-semibold tabular-nums bg-[#FBF8F4] text-[#1C1917]">
                      {m.stamps} من {shop.rewardTarget}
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
                  المكافأة: {shop.rewardLabel}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[15px] font-semibold tabular-nums text-[#57534E]">
                  {selected.stamps} من {shop.rewardTarget}
                </span>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="إغلاق"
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
                  تأكيد صرف المكافأة
                </p>
                <p className="text-[14px] text-[#57534E] leading-relaxed">
                  هتصرف «{shop.rewardLabel}» لـ {selected.name} وهيرجع الكارت
                  صفر. متأكد؟
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleRedeem()}
                    className="flex-1 h-[56px] rounded-[16px] text-white text-[17px] font-semibold disabled:opacity-60"
                    style={{ backgroundColor: shop.brandColor }}
                  >
                    أيوة، اصرف
                  </button>
                  <button
                    type="button"
                    onClick={() => setRedeemConfirm(false)}
                    className="flex-1 h-[56px] rounded-[16px] border border-[#EAE4DC] text-[17px] font-semibold text-[#1C1917]"
                  >
                    لأ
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
                    استخدم المكافأة
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleStamp()}
                    className="w-full h-[56px] rounded-[16px] border border-[#EAE4DC] text-[17px] font-semibold text-[#1C1917] disabled:opacity-60"
                  >
                    + ستامب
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
                    + ستامب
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
              صوّر الكارت بالكاميرا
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
              ضيف زبون جديد
            </h2>
            <input
              type="text"
              required
              placeholder="اسمك"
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
              حفظ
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

      {/* 5-second undo after a stamp */}
      {stampUndo && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-32px)] max-w-sm bg-white border border-[#EAE4DC] rounded-[16px] px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
          <span className="text-[13px] text-[#1C1917]">
            ختم لـ {stampUndo.memberName}
          </span>
          <button
            type="button"
            onClick={() => void handleStampUndo()}
            className="h-9 px-3 rounded-[10px] bg-[#1C1917] text-white text-[13px] font-semibold shrink-0"
          >
            تراجع ({stampUndo.secondsLeft})
          </button>
        </div>
      )}

      {/* 30-second undo after a redemption */}
      {undoState && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-32px)] max-w-sm bg-white border border-[#EAE4DC] rounded-[16px] px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
          <span className="text-[13px] text-[#1C1917]">
            صرفت مكافأة {undoState.memberName}
          </span>
          <button
            type="button"
            onClick={() => void handleUndo()}
            className="h-9 px-3 rounded-[10px] bg-[#1C1917] text-white text-[13px] font-semibold shrink-0"
          >
            تراجع ({undoState.secondsLeft})
          </button>
        </div>
      )}
    </main>
  );
}
