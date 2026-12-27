"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { SHOP_TZ, shiftKey, type Summary } from "@/lib/analytics";

const copy = {
  en: {
    range: "Period",
    today: "Today",
    yesterday: "Yesterday",
    last7: "Last 7 days",
    last30: "Last 30 days",
    all: "Since you joined",
    from: "From",
    to: "To",
    customers: "customers",
    visits: "visits",
    day: "day",
    days: "days",
    chartDay: "Customers a day",
    chartWeek: "Customers a week",
    repeat: "Came more than once",
    fourPlus: "Came 4+ times",
    completed: "Completed a card",
    rewards: "Took a reward",
    average: "Visits per customer",
    newMembers: "New customers",
    onFile: "Customers on file",
    listTitle: "Customers in this period",
    listEmpty: "No visits in this period.",
    back: "came back",
    first: "first visit",
    backCount: (n: number) => `${n} of them had been before`,
    recentTitle: "Latest visits",
    recentEmpty: "No visits in this period.",
    note: "Counted from your own visit log. A customer who comes twice in one day counts once that day.",
    capped: "Your history is long, so the oldest visits were not read for this page.",
    todayWord: "Today",
    onlyOnce: "only once",
    people: "customers",
    rangeWords: (from: string, to: string, days: number) =>
      `${from} → ${to} · ${days} ${days === 1 ? "day" : "days"}`,
  },
  ar: {
    range: "المدة",
    today: "النهاردة",
    yesterday: "امبارح",
    last7: "آخر ٧ أيام",
    last30: "آخر ٣٠ يوم",
    all: "من أول ما اشتركت",
    from: "من",
    to: "لحد",
    customers: "عميل",
    visits: "زيارة",
    day: "يوم",
    days: "يوم",
    chartDay: "العملاء في اليوم",
    chartWeek: "العملاء في الأسبوع",
    repeat: "زاروا أكتر من مرة",
    fourPlus: "زاروا ٤ مرات أو أكتر",
    completed: "كمّلوا الكارت",
    rewards: "خدوا مكافأة",
    average: "متوسط الزيارات للعميل",
    newMembers: "عملاء جدد",
    onFile: "عملاء عندك",
    listTitle: "عملاء المدة دي",
    listEmpty: "مفيش زيارات في المدة دي.",
    back: "رجع تاني",
    first: "أول زيارة",
    backCount: (n: number) => `${n} منهم كانوا جايين قبل كده`,
    recentTitle: "آخر الزيارات",
    recentEmpty: "مفيش زيارات في المدة دي.",
    note: "محسوبة من سجل الزيارات بتاعك. العميل اللي بيجي مرتين في يوم بيتحسب مرة واحدة.",
    capped: "تاريخك طويل، فالمكالمات القديمة خالص ماتقريتش للصفحة دي.",
    todayWord: "النهاردة",
    onlyOnce: "مرة واحدة بس",
    people: "عميل",
    rangeWords: (from: string, to: string, days: number) => `${from} → ${to} · ${days} يوم`,
  },
};

const AR_LOCALE = "ar-EG-u-nu-latn";

function dateLabel(key: string, lang: "en" | "ar"): string {
  const date = new Date(`${key}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return key;
  return new Intl.DateTimeFormat(lang === "ar" ? AR_LOCALE : "en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

function weekdayLabel(key: string, lang: "en" | "ar"): string {
  const date = new Date(`${key}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(lang === "ar" ? AR_LOCALE : "en-GB", {
    weekday: "short",
    timeZone: "UTC",
  }).format(date);
}

function whenLabel(iso: string, lang: "en" | "ar"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(lang === "ar" ? AR_LOCALE : "en-GB", {
    timeZone: SHOP_TZ,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function daysWord(count: number, lang: "en" | "ar"): string {
  if (lang === "en") return count === 1 ? "day" : "days";
  if (count === 1) return "يوم واحد";
  if (count === 2) return "يومين";
  if (count <= 10) return `${count} أيام`;
  return `${count} يوم`;
}

function phoneLabel(phone: string | null): string {
  const raw = (phone || "").replace(/[^\d]/g, "");
  if (!raw) return "";
  if (raw.startsWith("20") && raw.length === 12) return `0${raw.slice(2)}`;
  return raw;
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[16px] bg-white border border-[#EAE4DC] p-4">
      <p className="text-[12px] text-[#57534E] leading-snug">{label}</p>
      <p className="font-display text-[26px] font-semibold text-[#1C1917] tabular-nums leading-tight mt-1">
        {value}
      </p>
      {hint && <p className="text-[11px] text-[#78716C] mt-0.5">{hint}</p>}
    </div>
  );
}

export function AnalyticsClient({
  summary,
  joinKey,
  today,
}: {
  summary: Summary;
  joinKey: string;
  today: string;
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang];
  const [busy, setBusy] = useState(false);

  function go(from: string, to: string) {
    setBusy(true);
    router.push(`/app/analytics?from=${from}&to=${to}`);
  }

  const presets: { key: string; label: string; from: string; to: string }[] = [
    { key: "today", label: t.today, from: today, to: today },
    { key: "yesterday", label: t.yesterday, from: shiftKey(today, -1), to: shiftKey(today, -1) },
    { key: "week", label: t.last7, from: shiftKey(today, -6), to: today },
    { key: "month", label: t.last30, from: shiftKey(today, -29), to: today },
    { key: "all", label: t.all, from: joinKey, to: today },
  ];
  const activePreset = presets.find((p) => p.from === summary.from && p.to === summary.to);

  const max = Math.max(1, ...summary.series.map((point) => point.customers));
  const repeatTotal = summary.buckets.twice + summary.buckets.fourPlus;
  const rangeText = `${dateLabel(summary.from, lang)} → ${dateLabel(summary.to, lang)} · ${daysWord(summary.days, lang)}`;

  return (
    <div className="space-y-5">
      {/* The period, picked by the owner: quick presets, then any two dates. */}
      <div className="rounded-[18px] bg-white border border-[#EAE4DC] p-4 space-y-3">
        <p className="text-[12px] text-[#57534E]">{t.range}</p>
        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => {
            const active = activePreset?.key === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                disabled={busy}
                onClick={() => go(preset.from, preset.to)}
                aria-pressed={active}
                className={`min-h-[38px] px-3.5 rounded-[11px] border text-[13px] font-semibold transition-colors disabled:opacity-60 ${
                  active
                    ? "text-white border-transparent"
                    : "bg-[#FBF8F4] text-[#1C1917] border-[#EAE4DC]"
                }`}
                style={active ? { backgroundColor: "#A8532A" } : undefined}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="block text-[11px] text-[#57534E] mb-1">{t.from}</span>
            <input
              type="date"
              dir="ltr"
              value={summary.from}
              min={joinKey}
              max={today}
              disabled={busy}
              onChange={(e) => {
                const value = e.target.value;
                if (value) go(value, summary.to);
              }}
              className="w-full h-[42px] px-3 rounded-[11px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px] tabular-nums"
            />
          </label>
          <label className="block">
            <span className="block text-[11px] text-[#57534E] mb-1">{t.to}</span>
            <input
              type="date"
              dir="ltr"
              value={summary.to}
              min={joinKey}
              max={today}
              disabled={busy}
              onChange={(e) => {
                const value = e.target.value;
                if (value) go(summary.from, value);
              }}
              className="w-full h-[42px] px-3 rounded-[11px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px] tabular-nums"
            />
          </label>
        </div>
        <p className="text-[11px] text-[#78716C]">{rangeText}</p>
      </div>

      {/* The headline for the chosen period. */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[18px] p-4 text-white" style={{ backgroundColor: "#A8532A" }}>
          <p className="text-[12px] opacity-80">{t.customers}</p>
          <p className="font-display text-[38px] font-semibold tabular-nums leading-none mt-1">
            {summary.customers}
          </p>
          <p className="text-[12px] opacity-80 mt-1">
            {summary.visits} {t.visits}
          </p>
        </div>
        <div className="rounded-[18px] p-4 bg-white border border-[#EAE4DC]">
          <p className="text-[12px] text-[#57534E]">{t.average}</p>
          <p className="font-display text-[38px] font-semibold tabular-nums leading-none mt-1 text-[#1C1917]">
            {summary.averageVisits.toFixed(1)}
          </p>
          <p className="text-[12px] text-[#57534E] mt-1">
            {daysWord(summary.days, lang)}
          </p>
        </div>
      </div>

      {/* One chart, following the same period. */}
      <div className="rounded-[18px] bg-white border border-[#EAE4DC] p-4">
        <p className="text-[13px] font-semibold text-[#1C1917]">
          {summary.granularity === "day" ? t.chartDay : t.chartWeek}
        </p>
        {summary.series.length === 0 ? (
          <p className="mt-3 text-[13px] text-[#57534E]">{t.listEmpty}</p>
        ) : (
          <div className="mt-4 flex items-end justify-between gap-1.5 h-[132px] overflow-hidden">
            {summary.series.map((point) => {
              const height = Math.round((point.customers / max) * 96);
              return (
                <div
                  key={point.key}
                  className="flex-1 min-w-0 flex flex-col items-center justify-end gap-1"
                  title={`${dateLabel(point.key, lang)}: ${point.customers}`}
                >
                  {summary.series.length <= 14 && (
                    <span className="text-[11px] font-semibold tabular-nums text-[#1C1917]">
                      {point.customers}
                    </span>
                  )}
                  <div
                    className="w-full max-w-[64px] rounded-t-[5px]"
                    style={{
                      height: Math.max(point.customers > 0 ? 5 : 2, height),
                      backgroundColor: point.customers > 0 ? "#A8532A" : "#EAE4DC",
                    }}
                  />
                  {summary.series.length <= 14 && (
                    <span className="text-[10px] text-[#57534E] truncate w-full text-center">
                      {summary.granularity === "day"
                        ? weekdayLabel(point.key, lang)
                        : dateLabel(point.key, lang)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label={t.repeat} value={String(repeatTotal)} hint={`${t.onlyOnce}: ${summary.buckets.once}`} />
        <Stat label={t.fourPlus} value={String(summary.buckets.fourPlus)} />
        <Stat label={t.completed} value={String(summary.completedCards)} />
        <Stat
          label={t.rewards}
          value={String(summary.rewardsTaken)}
          hint={`${summary.rewardsMembers} ${t.people}`}
        />
        <Stat label={t.newMembers} value={String(summary.newMembers)} />
        <Stat label={t.onFile} value={String(summary.totalMembers)} />
      </div>

      <div className="rounded-[18px] bg-white border border-[#EAE4DC] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#EAE4DC] flex items-baseline justify-between gap-2">
          <p className="text-[13px] font-semibold text-[#1C1917]">{t.listTitle}</p>
          {summary.rangeCustomers.length > 0 && (
            <span className="text-[11px] text-[#57534E]">{t.backCount(summary.cameBackCount)}</span>
          )}
        </div>
        {summary.rangeCustomers.length === 0 ? (
          <p className="px-4 py-5 text-[13px] text-[#57534E]">{t.listEmpty}</p>
        ) : (
          <ul className="divide-y divide-[#EAE4DC]">
            {summary.rangeCustomers.slice(0, 40).map((customer) => (
              <li key={customer.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[15px] font-medium text-[#1C1917] truncate">{customer.name}</p>
                  <p className="text-[12px] text-[#57534E] tabular-nums" dir="ltr">
                    {phoneLabel(customer.phone)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                      customer.cameBack
                        ? "bg-[#A8532A]/10 text-[#8A4522]"
                        : "bg-[#FBF8F4] text-[#57534E]"
                    }`}
                  >
                    {customer.cameBack ? t.back : t.first}
                  </span>
                  <span className="px-2.5 py-1 rounded-[10px] text-[12px] font-semibold tabular-nums bg-[#FBF8F4] text-[#1C1917]">
                    {customer.visits}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-[18px] bg-white border border-[#EAE4DC] overflow-hidden">
        <p className="px-4 py-3 border-b border-[#EAE4DC] text-[13px] font-semibold text-[#1C1917]">
          {t.recentTitle}
        </p>
        {summary.recent.length === 0 ? (
          <p className="px-4 py-5 text-[13px] text-[#57534E]">{t.recentEmpty}</p>
        ) : (
          <ul className="divide-y divide-[#EAE4DC]">
            {summary.recent.map((visit) => (
              <li key={visit.key} className="px-4 py-2 flex items-center justify-between gap-3">
                <span className="text-[14px] text-[#1C1917] truncate">{visit.name}</span>
                <span className="text-[12px] text-[#57534E] tabular-nums shrink-0">
                  {whenLabel(visit.when, lang)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-[11px] text-[#78716C] leading-relaxed">
        {t.note}
        {summary.capped ? ` ${t.capped}` : ""}
      </p>
    </div>
  );
}
