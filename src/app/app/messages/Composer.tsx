"use client";

import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n";
import {
  nextCronRunIso,
  type AutomationRunsState,
  type ScheduledMessageItem,
} from "@/lib/shop-extras";

const copy = {
  en: {
    title: "Write to your members",
    hint: "Lands on their lock screen, through the card in their wallet. {name} and {shop} are filled in for you, and each member's card link is included automatically.",
    placeholder: "Your coffee is waiting — 20% off today",
    chars: (n: number, max: number) => `${n}/${max}`,
    segment: "Who gets it",
    all: "All members",
    lapsed: "Away 21+ days",
    near: "Close to a reward",
    one: "One member",
    onePlaceholder: "Name, phone, or card link",
    reachHonest: (deliverable: number, noPass: number) =>
      `Deliverable now: ${deliverable} · No wallet pass: ${noPass}`,
    reachEmpty: "No members in this group right now.",
    reachTypeOne: "Type a member name, phone, or card link to check pass availability.",
    send: "Send",
    sending: "Sending…",
    confirmTitle: (n: number) => `Send to ${n} deliverable ${n === 1 ? "pass" : "passes"}?`,
    confirmBody: (noPass: number) =>
      noPass > 0
        ? `It goes out right away and cannot be unsent. ${noPass} without a wallet pass will not receive it.`
        : "It goes out right away and cannot be unsent.",
    confirmYes: "Yes, send now",
    cancel: "Cancel",
    sent: (n: number) => `Delivered: ${n}`,
    failedLine: (n: number) => `Failed: ${n}`,
    unreachableLine: (n: number, details: string) =>
      details ? `Unreachable: ${n} (${details})` : `Unreachable: ${n}`,
    emptyText: "Write the message first",
    pickMember: "Pick the member",
    notFound: "No member matched that",
    noWallet: "Wallet sending is not set up yet",
    noPass: "That member has no wallet pass yet (unreachable: 1 — no wallet pass).",
    capped: "This batch covered the first 200 deliverable passes",
    upcomingTitle: "Upcoming scheduled messages",
    historyTitle: "Scheduled message history",
    statusPending: "Pending",
    statusSending: "Sending…",
    statusSent: "Sent",
    statusFailed: "Failed",
    statusCancelled: "Cancelled",
    lastRun: "Last run",
    nextRun: "Next run",
    never: "Never",
  },
  ar: {
    title: "ابعت لعملاءك",
    hint: "الرسالة بتوصل على شاشة القفل، عن طريق الكارت في المحفظة. {name} و{shop} بيتحطوا لوحدهم، ولينك كارت العميل بيتضاف تلقائي.",
    placeholder: "قهوتك مستنياك — خصم ٢٠٪ النهاردة",
    chars: (n: number, max: number) => `${n}/${max}`,
    segment: "مين هيوصله",
    all: "كل العملاء",
    lapsed: "غايبين ٢١ يوم أو أكتر",
    near: "قريبين من المكافأة",
    one: "عميل واحد",
    onePlaceholder: "اسم، رقم موبايل، أو لينك الكارت",
    reachHonest: (deliverable: number, noPass: number) =>
      `قابل للتوصيل الآن: ${deliverable} · بدون كارت محفظة: ${noPass}`,
    reachEmpty: "مفيش عملاء في الفئة دي دلوقتي.",
    reachTypeOne: "اكتب اسم العميل أو رقمه أو لينك الكارت للتأكد من وجود كارت محفظة.",
    send: "ابعت",
    sending: "بنبعت…",
    confirmTitle: (n: number) => `هتبعت لـ ${n} كارت جاهز للتوصيل؟`,
    confirmBody: (noPass: number) =>
      noPass > 0
        ? `الرسالة بتروح على طول ومش هينفع ترجعها. ${noPass} بدون كارت محفظة مش هتوصّلهم.`
        : "الرسالة بتروح على طول ومش هينفع ترجعها.",
    confirmYes: "أيوة، ابعت دلوقتي",
    cancel: "إلغاء",
    sent: (n: number) => `وصلت: ${n}`,
    failedLine: (n: number) => `فشلت: ${n}`,
    unreachableLine: (n: number, details: string) =>
      details ? `لم تصل: ${n} (${details})` : `لم تصل: ${n}`,
    emptyText: "اكتب الرسالة الأول",
    pickMember: "اختار العميل",
    notFound: "مفيش عميل بالبيانات دي",
    noWallet: "إرسال المحفظة لسه مش متظبط",
    noPass: "العميل ده معندوش كارت في المحفظة لسه (لم تصل: 1 — بدون كارت محفظة).",
    capped: "الدفعة دي غطت أول ٢٠٠ كارت جاهز",
    upcomingTitle: "الرسائل المجدولة القادمة",
    historyTitle: "سجل الرسائل المجدولة",
    statusPending: "قيد الانتظار",
    statusSending: "جاري الإرسال…",
    statusSent: "تم الإرسال",
    statusFailed: "فشلت",
    statusCancelled: "ملغاة",
    lastRun: "آخر تشغيل",
    nextRun: "التشغيل القادم",
    never: "لسه مشتغلش",
  },
};

type Segment = "all" | "lapsed" | "near" | "one";
const MAX_CHARS = 180;

function reasonLabel(code: string, lang: "en" | "ar"): string {
  switch (code) {
    case "no_pass":
      return lang === "ar" ? "بدون كارت محفظة" : "no wallet pass";
    case "google_daily_cap":
      return lang === "ar" ? "وصل للحد اليومي لجوجل" : "Google daily limit";
    case "wallet_not_configured":
      return lang === "ar" ? "المحفظة غير مفعلة" : "wallet not configured";
    case "no_recipients":
      return lang === "ar" ? "لا يوجد عملاء في الفئة" : "no matching recipients";
    case "sending_timeout":
      return lang === "ar" ? "انتهت مهلة الإرسال" : "sending timed out";
    case "shop_not_found":
      return lang === "ar" ? "المحل غير موجود" : "shop not found";
    default:
      return lang === "ar" ? code : code.replace(/_/g, " ");
  }
}

function formatReasons(
  reasons: Record<string, number> | undefined,
  lang: "en" | "ar"
): string {
  if (!reasons) return "";
  return Object.entries(reasons)
    .filter(([, count]) => count > 0)
    .map(([code, count]) => `${count} ${reasonLabel(code, lang)}`)
    .join(" · ");
}

function formatRunTime(iso: string | undefined, lang: "en" | "ar"): string {
  if (!iso) return copy[lang].never;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return copy[lang].never;
  return d.toLocaleString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function Composer({
  shopName,
  initialAutomationRuns,
}: {
  shopName: string;
  initialAutomationRuns?: AutomationRunsState;
}) {
  const { lang } = useLanguage();
  const t = copy[lang];
  const [text, setText] = useState("");
  const [segment, setSegment] = useState<Segment>("all");
  const [query, setQuery] = useState("");
  const [deliverable, setDeliverable] = useState<number | null>(null);
  const [noPass, setNoPass] = useState<number>(0);
  const [matched, setMatched] = useState<number>(0);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sendMode, setSendMode] = useState<"now" | "schedule">("now");
  const [scheduledAt, setScheduledAt] = useState("");
  const [scheduledItems, setScheduledItems] = useState<ScheduledMessageItem[]>([]);
  const [automationRuns, setAutomationRuns] = useState<AutomationRunsState>(
    initialAutomationRuns || {}
  );
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [result, setResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const loadScheduled = useCallback(async () => {
    try {
      const res = await fetch("/api/owner/messages", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        items?: ScheduledMessageItem[];
        automationRuns?: AutomationRunsState;
      };
      if (Array.isArray(data.items)) {
        setScheduledItems(data.items);
      }
      if (data.automationRuns) {
        setAutomationRuns(data.automationRuns);
      }
    } catch {
      // Ignore silently — composer still works without list.
    }
  }, []);

  useEffect(() => {
    void loadScheduled();
  }, [loadScheduled]);

  const upcomingItems = scheduledItems.filter(
    (i) => i.status === "pending" || i.status === "sending"
  );
  const historyItems = scheduledItems
    .filter(
      (i) =>
        i.status === "sent" || i.status === "failed" || i.status === "cancelled"
    )
    .slice()
    .sort(
      (a, b) =>
        new Date(b.sentAt || b.scheduledFor).getTime() -
        new Date(a.sentAt || a.scheduledFor).getTime()
    )
    .slice(0, 12);

  // Poll every 15s while there are pending or sending items so they leave "Upcoming" immediately once processed.
  useEffect(() => {
    if (upcomingItems.length === 0) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadScheduled();
      }
    }, 15_000);
    return () => clearInterval(timer);
  }, [upcomingItems.length, loadScheduled]);

  // Honest reach counter: always computed from members who actually hold a deliverable pass.
  useEffect(() => {
    let cancelled = false;
    const trimmedQuery = query.trim();

    if (segment === "one" && !trimmedQuery) {
      setDeliverable(null);
      setNoPass(0);
      setMatched(0);
      return;
    }

    const timer = setTimeout(
      async () => {
        try {
          const res = await fetch("/api/owner/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              segment,
              text: "…",
              ...(segment === "one" ? { query: trimmedQuery } : {}),
              dry_run: true,
            }),
          });
          const data = (await res.json()) as {
            count?: number;
            deliverable?: number;
            no_pass?: number;
            matched?: number;
          };
          if (!cancelled && res.ok) {
            const del =
              typeof data.deliverable === "number"
                ? data.deliverable
                : typeof data.count === "number"
                  ? data.count
                  : 0;
            const np = typeof data.no_pass === "number" ? data.no_pass : 0;
            const m = typeof data.matched === "number" ? data.matched : del + np;
            setDeliverable(del);
            setNoPass(np);
            setMatched(m);
          }
        } catch {
          if (!cancelled) {
            setDeliverable(null);
            setNoPass(0);
            setMatched(0);
          }
        }
      },
      segment === "one" ? 300 : 0
    );

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [segment, query]);

  async function submit(confirmed: boolean) {
    const body = text.trim();
    if (!body) {
      setResult({ ok: false, message: t.emptyText });
      return;
    }
    if (segment === "one" && !query.trim()) {
      setResult({ ok: false, message: t.pickMember });
      return;
    }
    let scheduledIso: string | undefined;
    if (sendMode === "schedule") {
      if (!scheduledAt) {
        setResult({
          ok: false,
          message:
            lang === "ar"
              ? "اختار وقت وتاريخ الإرسال الأول"
              : "Pick a date and time first",
        });
        return;
      }
      const parsedDate = new Date(scheduledAt);
      if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.getTime() < Date.now() + 60_000
      ) {
        setResult({
          ok: false,
          message:
            lang === "ar"
              ? "اختار وقت في المستقبل (بعد دقيقة على الأقل)"
              : "Pick a time at least 1 minute in the future",
        });
        return;
      }
      scheduledIso = parsedDate.toISOString();
    }
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/owner/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          segment,
          text: body,
          query: segment === "one" ? query.trim() : undefined,
          confirm: confirmed,
          ...(scheduledIso ? { scheduled_for: scheduledIso } : {}),
        }),
      });
      const data = (await res.json()) as {
        needs_confirm?: boolean;
        scheduled?: boolean;
        item?: ScheduledMessageItem;
        count?: number;
        deliverable?: number;
        no_pass?: number;
        sent?: number;
        failed?: number;
        unreachable?: number;
        unreachable_reasons?: Record<string, number>;
        google_native?: number;
        apple_native?: number;
        error?: string;
        multiple?: unknown[];
        capped?: boolean;
      };

      if (res.ok && data.scheduled && data.item) {
        setConfirming(false);
        setText("");
        setScheduledAt("");
        setScheduledItems((prev) => [...prev, data.item!]);
        setResult({
          ok: true,
          message:
            lang === "ar"
              ? "تمت جدولة الرسالة بنجاح"
              : "Message scheduled successfully",
        });
        return;
      }

      if (res.status === 409 && data.needs_confirm) {
        setConfirming(true);
        setDeliverable(
          typeof data.deliverable === "number"
            ? data.deliverable
            : (data.count ?? 0)
        );
        if (typeof data.no_pass === "number") setNoPass(data.no_pass);
        return;
      }
      if (data.multiple) {
        setResult({
          ok: false,
          message:
            lang === "ar"
              ? "في أكتر من عميل بنفس البيانات — اكتب الاسم كامل أو رقم الموبايل."
              : "Multiple members matched — type a full name or phone number.",
        });
        return;
      }
      if (!res.ok) {
        setResult({
          ok: false,
          message:
            data.error === "wallet_not_configured" ||
            data.error === "passlet_not_configured"
              ? t.noWallet
              : data.error === "not_found"
                ? t.notFound
                : data.error === "no_pass"
                  ? t.noPass
                  : data.error || t.emptyText,
        });
        return;
      }
      const sentCount = data.sent ?? 0;
      const failedCount = data.failed ?? 0;
      const unreachableCount = data.unreachable ?? 0;
      const details = formatReasons(data.unreachable_reasons, lang);
      const instantCount = data.google_native ?? 0;
      setConfirming(false);

      const parts = [t.sent(sentCount)];
      if (instantCount > 0) {
        parts.push(
          lang === "ar" ? "فوري عبر Google Wallet" : "instant via Google Wallet"
        );
      }
      if (failedCount > 0) parts.push(t.failedLine(failedCount));
      if (unreachableCount > 0) parts.push(t.unreachableLine(unreachableCount, details));
      if (data.capped) parts.push(t.capped);

      setResult({
        ok: sentCount > 0 && failedCount === 0,
        message: parts.join(" · "),
      });
    } catch {
      setResult({ ok: false, message: t.emptyText });
    } finally {
      setBusy(false);
    }
  }

  const segments: { key: Segment; label: string }[] = [
    { key: "all", label: t.all },
    { key: "lapsed", label: t.lapsed },
    { key: "near", label: t.near },
    { key: "one", label: t.one },
  ];

  const scheduledLastRun = automationRuns.scheduled?.lastRunAt;
  const scheduledNextRun = nextCronRunIso("scheduled");

  return (
    <section className="bg-white rounded-[16px] border border-[#EAE4DC] p-5 space-y-4">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[15px] font-semibold text-[#1C1917]">{t.title}</p>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FBF8F4] border border-[#EAE4DC] text-[11.5px] font-medium text-[#57534E]">
            {lang === "ar" ? `المرسل: ${shopName}` : `From: ${shopName}`}
          </span>
        </div>
        <p className="text-[12px] leading-relaxed text-[#57534E]">{t.hint}</p>
      </div>

      <div>
        <label htmlFor="composer-message" className="sr-only">
          {t.title}
        </label>
        <textarea
          id="composer-message"
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX_CHARS))}
          rows={3}
          placeholder={t.placeholder}
          className="w-full px-3.5 py-3 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px] leading-relaxed resize-none focus:outline-2 focus:outline-[#A8532A]"
        />
        <p className="mt-1 text-[11px] text-[#57534E] tabular-nums">
          {t.chars(text.length, MAX_CHARS)}
        </p>
      </div>

      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#57534E] mb-2">
          {t.segment}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {segments.map((option) => {
            const active = segment === option.key;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => {
                  setSegment(option.key);
                  setResult(null);
                  setConfirming(false);
                }}
                aria-pressed={active}
                className={`min-h-[44px] px-3.5 rounded-[10px] text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#F3EFEA] text-[#1C1917] font-semibold"
                    : "text-[#57534E] hover:text-[#1C1917] hover:bg-[#F6F4F1]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {segment === "one" && (
          <input
            type="text"
            aria-label={t.onePlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.onePlaceholder}
            className="mt-2 w-full h-[46px] px-3.5 rounded-[11px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px]"
          />
        )}

        <p className="mt-2 text-[12px] font-medium text-[#57534E] tabular-nums">
          {segment === "one" && !query.trim()
            ? t.reachTypeOne
            : deliverable === null
              ? ""
              : matched === 0 && noPass === 0
                ? segment === "one"
                  ? t.notFound
                  : t.reachEmpty
                : t.reachHonest(deliverable, noPass)}
        </p>
      </div>

      <div className="pt-2 border-t border-[#EAE4DC] space-y-3">
        <div className="inline-flex rounded-[12px] bg-[#FBF8F4] border border-[#EAE4DC] p-1 gap-1">
          <button
            type="button"
            onClick={() => {
              setSendMode("now");
              setConfirming(false);
            }}
            className={`min-h-[38px] px-3.5 rounded-[9px] text-[13px] font-semibold cursor-pointer transition-colors ${
              sendMode === "now"
                ? "bg-white text-[#1C1917] shadow-[0_1px_2px_rgba(28,25,23,0.06)]"
                : "text-[#57534E]"
            }`}
          >
            {lang === "ar" ? "ابعت دلوقتي" : "Send now"}
          </button>
          <button
            type="button"
            onClick={() => {
              setSendMode("schedule");
              setConfirming(false);
            }}
            className={`min-h-[38px] px-3.5 rounded-[9px] text-[13px] font-semibold cursor-pointer transition-colors ${
              sendMode === "schedule"
                ? "bg-white text-[#1C1917] shadow-[0_1px_2px_rgba(28,25,23,0.06)]"
                : "text-[#57534E]"
            }`}
          >
            {lang === "ar" ? "جدولة لوقت تاني" : "Schedule for later"}
          </button>
        </div>

        {sendMode === "schedule" && (
          <div className="space-y-1">
            <label
              htmlFor="composer-schedule-time"
              className="block text-[12.5px] font-medium text-[#1C1917]"
            >
              {lang === "ar" ? "التاريخ والوقت" : "Date & time"}
            </label>
            <input
              id="composer-schedule-time"
              type="datetime-local"
              dir="ltr"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full sm:w-auto h-[46px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px]"
            />
          </div>
        )}

        <p className="text-[11.5px] text-[#57534E] tabular-nums">
          {t.lastRun}: {formatRunTime(scheduledLastRun, lang)} · {t.nextRun}:{" "}
          {formatRunTime(scheduledNextRun, lang)}
        </p>
      </div>

      {confirming ? (
        <div
          role="alertdialog"
          aria-labelledby="composer-confirm-title"
          className="rounded-[12px] border border-[#E6D3C4] bg-[#FBF1EA] p-3.5 space-y-2.5"
        >
          <p
            id="composer-confirm-title"
            className="text-[14px] font-semibold text-[#1C1917]"
          >
            {t.confirmTitle(deliverable ?? 0)}
          </p>
          <p className="text-[12px] text-[#57534E]">{t.confirmBody(noPass)}</p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void submit(true)}
              className="h-[44px] px-4 rounded-[10px] bg-[#A8532A] text-white text-[13px] font-semibold disabled:opacity-60 cursor-pointer"
            >
              {busy ? t.sending : t.confirmYes}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="h-[44px] px-4 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-semibold text-[#1C1917] cursor-pointer"
            >
              {t.cancel}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy || !text.trim()}
          onClick={() => void submit(false)}
          className="h-[46px] px-5 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[14px] font-semibold disabled:opacity-50 cursor-pointer"
        >
          {busy
            ? t.sending
            : sendMode === "schedule"
              ? lang === "ar"
                ? "جدولة الرسالة"
                : "Schedule message"
              : t.send}
        </button>
      )}

      {result && (
        <p
          role="status"
          className={`text-[13px] font-medium ${
            result.ok ? "text-emerald-700" : "text-[#C0362C]"
          }`}
        >
          {result.message}
        </p>
      )}

      {upcomingItems.length > 0 && (
        <div className="pt-4 border-t border-[#EAE4DC] space-y-2.5">
          <p className="text-[12px] font-bold uppercase tracking-wide text-[#57534E]">
            {t.upcomingTitle}
          </p>
          <div className="space-y-2">
            {upcomingItems.map((item) => {
              const isSending = item.status === "sending";
              return (
                <div
                  key={item.id}
                  className="rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] px-3.5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          isSending
                            ? "bg-amber-100 text-amber-900"
                            : "bg-blue-50 text-blue-800 border border-blue-200"
                        }`}
                      >
                        {isSending ? t.statusSending : t.statusPending}
                      </span>
                      <span className="text-[12px] text-[#57534E] tabular-nums" dir="ltr">
                        {new Date(item.scheduledFor).toLocaleString(
                          lang === "ar" ? "ar-EG-u-nu-latn" : "en-US"
                        )}{" "}
                        · {item.segment}
                      </span>
                    </div>
                    <p className="text-[13.5px] font-medium text-[#1C1917] break-words">
                      {item.text}
                    </p>
                  </div>
                  {!isSending && (
                    <button
                      type="button"
                      disabled={cancellingId === item.id}
                      onClick={async () => {
                        setCancellingId(item.id);
                        try {
                          const res = await fetch(
                            `/api/owner/messages?id=${encodeURIComponent(item.id)}`,
                            { method: "DELETE" }
                          );
                          if (res.ok) {
                            setScheduledItems((prev) =>
                              prev.map((x) =>
                                x.id === item.id
                                  ? { ...x, status: "cancelled" }
                                  : x
                              )
                            );
                          }
                        } finally {
                          setCancellingId(null);
                        }
                      }}
                      className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-semibold text-[#C0362C] shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      {t.cancel}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {historyItems.length > 0 && (
        <div className="pt-4 border-t border-[#EAE4DC] space-y-2.5">
          <p className="text-[12px] font-bold uppercase tracking-wide text-[#57534E]">
            {t.historyTitle}
          </p>
          <div className="space-y-2">
            {historyItems.map((item) => {
              const badgeCls =
                item.status === "sent"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : item.status === "failed"
                    ? "bg-red-50 text-red-800 border border-red-200"
                    : "bg-[#F5F2EE] text-[#57534E] border border-[#EAE4DC]";
              const badgeText =
                item.status === "sent"
                  ? t.statusSent
                  : item.status === "failed"
                    ? t.statusFailed
                    : t.statusCancelled;
              const reasonsText = formatReasons(item.unreachableReasons, lang);
              return (
                <div
                  key={item.id}
                  className="rounded-[12px] border border-[#EAE4DC] bg-white px-3.5 py-3 space-y-1"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${badgeCls}`}
                    >
                      {badgeText}
                    </span>
                    <span className="text-[12px] text-[#57534E] tabular-nums" dir="ltr">
                      {new Date(item.sentAt || item.scheduledFor).toLocaleString(
                        lang === "ar" ? "ar-EG-u-nu-latn" : "en-US"
                      )}{" "}
                      · {item.segment}
                    </span>
                  </div>
                  <p className="text-[13.5px] font-medium text-[#1C1917] break-words">
                    {item.text}
                  </p>
                  {item.status === "sent" && (
                    <p className="text-[12px] text-[#57534E] tabular-nums">
                      {t.sent(item.sentCount ?? 0)} · {t.failedLine(item.failedCount ?? 0)}
                      {(item.unreachableCount ?? 0) > 0
                        ? ` · ${t.unreachableLine(item.unreachableCount ?? 0, reasonsText)}`
                        : ""}
                    </p>
                  )}
                  {item.status === "failed" && (
                    <p className="text-[12px] text-[#C0362C]">
                      {item.error
                        ? reasonLabel(item.error, lang)
                        : lang === "ar"
                          ? "تعذر الإرسال"
                          : "Delivery failed"}
                      {(item.unreachableCount ?? 0) > 0
                        ? ` · ${t.unreachableLine(item.unreachableCount ?? 0, reasonsText)}`
                        : ""}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
