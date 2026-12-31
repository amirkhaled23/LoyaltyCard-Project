"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n";
import type { ScheduledMessageItem } from "@/lib/shop-extras";

const copy = {
  en: {
    title: "Write to your members",
    hint: "Lands on their lock screen, through the card in their wallet. {name} and {shop} are filled in for you.",
    placeholder: "Your coffee is waiting — 20% off today",
    chars: (n: number, max: number) => `${n}/${max}`,
    segment: "Who gets it",
    all: "All members",
    lapsed: "Away 21+ days",
    near: "Close to a reward",
    one: "One member",
    onePlaceholder: "Name, phone, or card link",
    reach: (n: number) => (n === 1 ? "Reaches 1 pass" : `Reaches ${n} passes`),
    reachOf: (n: number, total: number) => `Reaches ${n} of ${total} members`,
    reachMatched: (n: number, matched: number, withPass: number, total: number) =>
      `Reaches ${n} of ${matched} in this group (${withPass} of ${total} have a wallet card)`,
    reachEmpty: "Nobody in this group right now",
    reachEmptyWithPass: (withPass: number, total: number) =>
      `Nobody in this group right now (${withPass} of ${total} members have a wallet card).`,
    reachGroupNoPass: (matched: number, withPass: number, total: number) =>
      `${matched} ${matched === 1 ? "customer is" : "customers are"} in this group, but none has a wallet card yet (${withPass} of ${total} overall do).`,
    reachNoPass: (total: number) =>
      `None of your ${total} members has a wallet pass yet, so there is nowhere for a message to land.`,
    send: "Send",
    sending: "Sending…",
    confirmTitle: (n: number) => `Send to all ${n} members?`,
    confirmBody: "It goes out right away and cannot be unsent.",
    confirmYes: "Yes, send to everyone",
    cancel: "Cancel",
    sent: (n: number) => `Sent to ${n}`,
    failedLine: (n: number) => `${n} failed`,
    emptyText: "Write the message first",
    pickMember: "Pick the member",
    notFound: "No member matched that",
    noWallet: "Wallet sending is not set up yet",
    noPass: "That member has no wallet pass yet",
    capped: "This batch covered the first 200 members",
  },
  ar: {
    title: "ابعت لعملاءك",
    hint: "الرسالة بتوصل على شاشة القفل، عن طريق الكارت في المحفظة. {name} و{shop} بيتحطوا لوحدهم.",
    placeholder: "قهوتك مستنياك — خصم ٢٠٪ النهاردة",
    chars: (n: number, max: number) => `${n}/${max}`,
    segment: "مين هيوصله",
    all: "كل العملاء",
    lapsed: "غايبين ٢١ يوم أو أكتر",
    near: "قريبين من المكافأة",
    one: "عميل واحد",
    onePlaceholder: "اسم، رقم موبايل، أو لينك الكارت",
    reach: (n: number) => (n === 1 ? "هيوصل لكارت واحد" : `هيوصل لـ ${n} كارت`),
    reachOf: (n: number, total: number) => `هيوصل لـ ${n} من ${total} عميل`,
    reachMatched: (n: number, matched: number, withPass: number, total: number) =>
      `هيوصل لـ ${n} من ${matched} في الفئة دي (${withPass} من ${total} عندهم كارت محفظة)`,
    reachEmpty: "مفيش حد في المجموعة دي دلوقتي",
    reachEmptyWithPass: (withPass: number, total: number) =>
      `مفيش عملاء في الفئة دي دلوقتي (${withPass} من ${total} عندهم كارت محفظة).`,
    reachGroupNoPass: (matched: number, withPass: number, total: number) =>
      `في ${matched} ${matched === 1 ? "عميل" : "عملاء"} في الفئة دي، بس ولا واحد منهم عنده كارت محفظة لسه (${withPass} من ${total} إجمالاً عندهم).`,
    reachNoPass: (total: number) =>
      `مفيش ولا عميل من ${total} عنده كارت في المحفظة لسه، فمفيش مكان الرسالة توصل فيه.`,
    send: "ابعت",
    sending: "بنبعت…",
    confirmTitle: (n: number) => `هتبعت لكل ${n} عميل؟`,
    confirmBody: "الرسالة بتروح على طول ومش هينفع ترجعها.",
    confirmYes: "أيوة، ابعت للكل",
    cancel: "إلغاء",
    sent: (n: number) => `اتبعتت لـ ${n}`,
    failedLine: (n: number) => `${n} فشلوا`,
    emptyText: "اكتب الرسالة الأول",
    pickMember: "اختار العميل",
    notFound: "مفيش عميل بالبيانات دي",
    noWallet: "إرسال المحفظة لسه مش متظبط",
    noPass: "العميل ده معندوش كارت في المحفظة لسه",
    capped: "الدفعة دي غطت أول ٢٠٠ عميل",
  },
};

type Segment = "all" | "lapsed" | "near" | "one";
const MAX_CHARS = 180;

export function Composer({ shopName }: { shopName: string }) {
  const { lang } = useLanguage();
  const t = copy[lang];
  const [text, setText] = useState("");
  const [segment, setSegment] = useState<Segment>("all");
  const [query, setQuery] = useState("");
  const [count, setCount] = useState<number | null>(null);
  const [total, setTotal] = useState(0);
  const [withPass, setWithPass] = useState(0);
  const [matched, setMatched] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sendMode, setSendMode] = useState<"now" | "schedule">("now");
  const [scheduledAt, setScheduledAt] = useState("");
  const [scheduledItems, setScheduledItems] = useState<ScheduledMessageItem[]>([]);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [result, setResult] = useState<{
    ok: boolean;
    sent?: number;
    failed?: number;
    message: string;
  } | null>(null);

  async function loadScheduled() {
    try {
      const res = await fetch("/api/owner/messages");
      if (!res.ok) return;
      const data = (await res.json()) as { items?: ScheduledMessageItem[] };
      if (Array.isArray(data.items)) {
        setScheduledItems(data.items);
      }
    } catch {
      // Ignore silently — composer still works without list.
    }
  }

  useEffect(() => {
    void loadScheduled();
  }, []);

  // How many passes this would reach, before anything is sent.
  useEffect(() => {
    let cancelled = false;
    async function reach() {
      if (segment === "one") {
        setCount(null);
        return;
      }
      try {
        const res = await fetch("/api/owner/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            segment,
            text: "…",
            dry_run: true,
          }),
        });
        const data = (await res.json()) as {
          count?: number;
          total?: number;
          with_pass?: number;
          matched?: number;
        };
        if (!cancelled) {
          const nextCount = typeof data.count === "number" ? data.count : 0;
          const nextTotal = typeof data.total === "number" ? data.total : 0;
          setCount(nextCount);
          setTotal(nextTotal);
          setWithPass(
            typeof data.with_pass === "number" ? data.with_pass : nextCount
          );
          setMatched(
            typeof data.matched === "number" ? data.matched : nextCount
          );
        }
      } catch {
        if (!cancelled) setCount(null);
      }
    }
    void reach();
    return () => {
      cancelled = true;
    };
  }, [segment]);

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
      if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() < Date.now() + 60_000) {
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
        sent?: number;
        failed?: number;
        google_native?: number;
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
        setCount(data.count ?? null);
        return;
      }
      if (data.multiple) {
        setResult({ ok: false, message: t.notFound });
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
      const instantCount = data.google_native ?? 0;
      setConfirming(false);
      const instantSuffix =
        instantCount > 0
          ? lang === "ar"
            ? " · فوري عبر Google Wallet"
            : " · instant via Google Wallet"
          : "";
      setResult({
        ok: failedCount === 0,
        sent: sentCount,
        failed: failedCount,
        message:
          failedCount > 0
            ? `${t.sent(sentCount)}${instantSuffix} · ${t.failedLine(failedCount)}`
            : `${t.sent(sentCount)}${instantSuffix}`,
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

  return (
    <section className="bg-white rounded-[16px] border border-[#EAE4DC] p-5 space-y-4">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[15px] font-semibold text-[#1C1917]">{t.title}</p>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FBF8F4] border border-[#EAE4DC] text-[11.5px] font-medium text-[#57534E]">
            {lang === "ar" ? `المرسل: ${shopName}` : `From: ${shopName}`}
          </span>
        </div>
        <p className="text-[12px] leading-relaxed text-[#57534E]">
          {t.hint}
        </p>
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

        <p className="mt-2 text-[12px] text-[#57534E]">
          {segment === "one"
            ? t.reach(1)
            : count === null
              ? ""
              : count > 0
                ? segment === "all"
                  ? t.reachOf(count, total)
                  : matched > count
                    ? t.reachMatched(count, matched, withPass, total)
                    : t.reach(count)
                : withPass === 0 && total > 0
                  ? t.reachNoPass(total)
                  : matched === 0
                    ? withPass > 0
                      ? t.reachEmptyWithPass(withPass, total)
                      : t.reachEmpty
                    : t.reachGroupNoPass(matched, withPass, total)}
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
      </div>

      {confirming ? (
        <div role="alertdialog" aria-labelledby="composer-confirm-title" className="rounded-[12px] border border-[#E6D3C4] bg-[#FBF1EA] p-3.5 space-y-2.5">
          <p id="composer-confirm-title" className="text-[14px] font-semibold text-[#1C1917]">
            {t.confirmTitle(count ?? 0)}
          </p>
          <p className="text-[12px] text-[#57534E]">{t.confirmBody}</p>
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

      {scheduledItems.filter((i) => i.status === "pending").length > 0 && (
        <div className="pt-4 border-t border-[#EAE4DC] space-y-2.5">
          <p className="text-[12px] font-bold uppercase tracking-wide text-[#57534E]">
            {lang === "ar" ? "الرسائل المجدولة القادمة" : "Upcoming scheduled messages"}
          </p>
          <div className="space-y-2">
            {scheduledItems
              .filter((i) => i.status === "pending")
              .map((item) => (
                <div
                  key={item.id}
                  className="rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] px-3.5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[13.5px] font-medium text-[#1C1917] break-words">
                      {item.text}
                    </p>
                    <p className="text-[12px] text-[#57534E] tabular-nums" dir="ltr">
                      {new Date(item.scheduledFor).toLocaleString(
                        lang === "ar" ? "ar-EG-u-nu-latn" : "en-US"
                      )}{" "}
                      · {item.segment}
                    </p>
                  </div>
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
                              x.id === item.id ? { ...x, status: "cancelled" } : x
                            )
                          );
                        }
                      } finally {
                        setCancellingId(null);
                      }
                    }}
                    className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-semibold text-[#C0362C] shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {lang === "ar" ? "إلغاء" : "Cancel"}
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}
    </section>
  );
}
