"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { SHOP_TZ, shiftKey, type Summary } from "@/lib/analytics";

const ACCENT = "#A8532A";
const HAIRLINE = "#EAE6E0";

const copy = {
  en: {
    period: "Period",
    today: "Today",
    yesterday: "Yesterday",
    last7: "7 days",
    last30: "30 days",
    all: "All time",
    from: "From",
    to: "To",
    customers: "Customers",
    visits: "Visits",
    average: "Visits per customer",
    chartDay: "Customers a day",
    chartWeek: "Customers a week",
    repeat: "Came more than once",
    fourPlus: "Came 4+ times",
    completed: "Cards completed",
    rewards: "Rewards taken",
    newMembers: "New customers",
    onFile: "Customers on file",
    oneAway: "One stamp from a reward",
    lapsed: "Away 21+ days",
    afterNudge: "Came back after a message",
    tableTitle: "Customers in this period",
    name: "Customer",
    phone: "Mobile",
    visitsCol: "Visits",
    type: "Type",
    back: "came back",
    first: "first visit",
    tableEmpty: "No visits in this period.",
    recentTitle: "Latest visits",
    recentEmpty: "No visits in this period.",
    time: "When",
    note: "Counted from your own visit log. A customer who comes twice in one day counts once that day.",
    capped: "Your history is long, so the oldest visits were not read for this page.",
    onlyOnce: "only once",
    people: "customers",
  },
  ar: {
    period: "المدة",
    today: "النهاردة",
    yesterday: "امبارح",
    last7: "٧ أيام",
    last30: "٣٠ يوم",
    all: "من الأول",
    from: "من",
    to: "لحد",
    customers: "عملاء",
    visits: "زيارات",
    average: "زيارات للعميل",
    chartDay: "العملاء في اليوم",
    chartWeek: "العملاء في الأسبوع",
    repeat: "زاروا أكتر من مرة",
    fourPlus: "زاروا ٤+ مرات",
    completed: "كمّلوا الكارت",
    rewards: "خدوا مكافأة",
    newMembers: "عملاء جداد",
    onFile: "عملاء عندك",
    oneAway: "فاضلهم ختم للمكافأة",
    lapsed: "غايبين ٢١ يوم أو أكتر",
    afterNudge: "رجعوا بعد رسالة",
    tableTitle: "عملاء المدة دي",
    name: "العميل",
    phone: "الموبايل",
    visitsCol: "زيارات",
    type: "النوع",
    back: "رجع تاني",
    first: "أول زيارة",
    tableEmpty: "مفيش زيارات في المدة دي.",
    recentTitle: "آخر الزيارات",
    recentEmpty: "مفيش زيارات في المدة دي.",
    time: "الوقت",
    note: "محسوبة من سجل الزيارات بتاعك. العميل اللي بيجي مرتين في يوم بيتحسب مرة واحدة.",
    capped: "تاريخك طويل، فالزيارات القديم خالص ماتقريتش للصفحة دي.",
    onlyOnce: "مرة واحدة بس",
    people: "عميل",
  },
};

const AR_LOCALE = "ar-EG-u-nu-latn";

function daysWord(count: number, lang: "en" | "ar"): string {
  if (lang === "en") return count === 1 ? "day" : "days";
  if (count === 1) return "يوم واحد";
  if (count === 2) return "يومين";
  if (count <= 10) return `${count} أيام`;
  return `${count} يوم`;
}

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

function phoneLabel(phone: string | null): string {
  const raw = (phone || "").replace(/[^\d]/g, "");
  if (!raw) return "";
  if (raw.startsWith("20") && raw.length === 12) return `0${raw.slice(2)}`;
  return raw;
}

function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`bg-white rounded-[16px] border ${className}`}
      style={{ borderColor: HAIRLINE }}
    >
      {children}
    </section>
  );
}

function Figure({
  label,
  value,
  hint,
  accent = false,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div className="px-5 py-4">
      <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8C8780]">
        {label}
      </p>
      <p
        className="mt-2 font-display text-[30px] font-semibold leading-none tabular-nums"
        style={{ color: accent ? ACCENT : "#1C1917" }}
      >
        {value}
      </p>
      {hint && <p className="mt-1.5 text-[11px] text-[#8C8780]">{hint}</p>}
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="bg-white rounded-[14px] border px-4 py-3.5"
      style={{ borderColor: HAIRLINE }}
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8C8780]">
        {label}
      </p>
      <p className="mt-1.5 font-display text-[22px] font-semibold leading-none tabular-nums text-[#1C1917]">
        {value}
      </p>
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
  const rangeText = `${dateLabel(summary.from, lang)} – ${dateLabel(summary.to, lang)} · ${daysWord(summary.days, lang)}`;
  const dense = summary.series.length > 14;

  return (
    <div className="space-y-6">
      {/* Period: presets on the left, exact dates on the right. */}
      <Card className="px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {presets.map((preset) => {
              const active = activePreset?.key === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  disabled={busy}
                  onClick={() => go(preset.from, preset.to)}
                  aria-pressed={active}
                  className={`h-[34px] px-3 rounded-[9px] text-[13px] font-medium transition-colors disabled:opacity-60 ${
                    active
                      ? "text-[#1C1917]"
                      : "text-[#6B665F] hover:text-[#1C1917] hover:bg-[#F6F4F1]"
                  }`}
                  style={active ? { backgroundColor: "#F3EFEA" } : undefined}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              dir="ltr"
              value={summary.from}
              min={joinKey}
              max={today}
              disabled={busy}
              onChange={(e) => {
                if (e.target.value) go(e.target.value, summary.to);
              }}
              aria-label={t.from}
              className="h-[34px] px-2.5 rounded-[9px] border bg-white text-[13px] tabular-nums text-[#1C1917]"
              style={{ borderColor: HAIRLINE }}
            />
            <span className="text-[#B4AFA8]">–</span>
            <input
              type="date"
              dir="ltr"
              value={summary.to}
              min={joinKey}
              max={today}
              disabled={busy}
              onChange={(e) => {
                if (e.target.value) go(summary.from, e.target.value);
              }}
              aria-label={t.to}
              className="h-[34px] px-2.5 rounded-[9px] border bg-white text-[13px] tabular-nums text-[#1C1917]"
              style={{ borderColor: HAIRLINE }}
            />
          </div>
        </div>
        <p className="mt-3 text-[11px] text-[#8C8780]">{rangeText}</p>
      </Card>

      {/* The three figures that answer the question, in one quiet row. */}
      <Card className="grid grid-cols-3">
        <Figure label={t.customers} value={String(summary.customers)} accent />
        <div className="border-s" style={{ borderColor: HAIRLINE }}>
          <Figure label={t.visits} value={String(summary.visits)} />
        </div>
        <div className="border-s" style={{ borderColor: HAIRLINE }}>
          <Figure
            label={t.average}
            value={summary.averageVisits.toFixed(1)}
            hint={daysWord(summary.days, lang)}
          />
        </div>
      </Card>

      {/* One chart, inside its card, bars capped. */}
      <Card className="px-5 py-4">
        <p className="text-[13px] font-semibold text-[#1C1917]">
          {summary.granularity === "day" ? t.chartDay : t.chartWeek}
        </p>
        {summary.series.length === 0 ? (
          <p className="mt-4 text-[13px] text-[#8C8780]">{t.tableEmpty}</p>
        ) : (
          <div className="mt-5">
            <div className="flex items-end justify-start gap-2 h-[148px]">
              {summary.series.map((point) => {
                const height = Math.round((point.customers / max) * 104);
                return (
                  <div
                    key={point.key}
                    className="flex-1 min-w-0 max-w-[64px] flex flex-col items-center justify-end gap-1.5"
                    title={`${dateLabel(point.key, lang)}: ${point.customers}`}
                  >
                    <span className="text-[11px] tabular-nums text-[#6B665F]">
                      {point.customers > 0 || !dense ? point.customers : ""}
                    </span>
                    <div
                      className="w-full max-w-[38px] rounded-t-[4px]"
                      style={{
                        height: Math.max(point.customers > 0 ? 4 : 1, height),
                        backgroundColor: point.customers > 0 ? ACCENT : "#E7E3DD",
                      }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-0 flex gap-2" style={{ borderTop: `1px solid ${HAIRLINE}` }}>
              {summary.series.map((point) => (
                <div key={point.key} className="flex-1 min-w-0 max-w-[64px] pt-1.5 text-center">
                  <span className="text-[10px] text-[#8C8780] truncate block">
                    {summary.granularity === "day"
                      ? weekdayLabel(point.key, lang)
                      : dateLabel(point.key, lang)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Six numbers, three across, so the grid stays even. */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <StatTile label={t.repeat} value={String(repeatTotal)} />
        <StatTile label={t.fourPlus} value={String(summary.buckets.fourPlus)} />
        <StatTile label={t.completed} value={String(summary.completedCards)} />
        <StatTile label={t.rewards} value={String(summary.rewardsTaken)} />
        <StatTile label={t.newMembers} value={String(summary.newMembers)} />
        <StatTile label={t.onFile} value={String(summary.totalMembers)} />
        <StatTile label={t.oneAway} value={String(summary.oneAway)} />
        <StatTile label={t.lapsed} value={String(summary.lapsed)} />
        <StatTile label={t.afterNudge} value={String(summary.cameBackAfterNudge)} />
      </div>

      {/* Customers, as a table with aligned columns. */}
      <Card className="overflow-hidden">
        <div className="px-5 py-3.5 flex items-baseline justify-between gap-3">
          <p className="text-[13px] font-semibold text-[#1C1917]">{t.tableTitle}</p>
          {summary.rangeCustomers.length > 0 && (
            <span className="text-[11px] text-[#8C8780]">
              {summary.cameBackCount} {t.back}
            </span>
          )}
        </div>
        {summary.rangeCustomers.length === 0 ? (
          <p className="px-5 pb-5 text-[13px] text-[#8C8780]">{t.tableEmpty}</p>
        ) : (
          <table className="w-full text-[13px] border-t" style={{ borderColor: HAIRLINE }}>
            <thead>
              <tr className="text-[11px] uppercase tracking-[0.06em] text-[#8C8780]">
                <th className="px-5 py-2 font-medium text-start">{t.name}</th>
                <th className="px-3 py-2 font-medium text-start">{t.phone}</th>
                <th className="px-3 py-2 font-medium text-end">{t.visitsCol}</th>
                <th className="px-5 py-2 font-medium text-end">{t.type}</th>
              </tr>
            </thead>
            <tbody>
              {summary.rangeCustomers.slice(0, 40).map((customer) => (
                <tr key={customer.id} className="border-t" style={{ borderColor: "#F1EEE9" }}>
                  <td className="px-5 py-2.5 text-[#1C1917] font-medium truncate max-w-[220px]">
                    {customer.name}
                  </td>
                  <td className="px-3 py-2.5 text-[#6B665F] tabular-nums" dir="ltr">
                    {phoneLabel(customer.phone)}
                  </td>
                  <td className="px-3 py-2.5 text-end tabular-nums text-[#1C1917]">
                    {customer.visits}
                  </td>
                  <td className="px-5 py-2.5 text-end">
                    <span className="text-[11px] text-[#8C8780]">
                      {customer.cameBack ? t.back : t.first}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* Latest visits, same shape as the table above. */}
      <Card className="overflow-hidden">
        <p className="px-5 py-3.5 text-[13px] font-semibold text-[#1C1917]">{t.recentTitle}</p>
        {summary.recent.length === 0 ? (
          <p className="px-5 pb-5 text-[13px] text-[#8C8780]">{t.recentEmpty}</p>
        ) : (
          <table className="w-full text-[13px] border-t" style={{ borderColor: HAIRLINE }}>
            <thead>
              <tr className="text-[11px] uppercase tracking-[0.06em] text-[#8C8780]">
                <th className="px-5 py-2 font-medium text-start">{t.name}</th>
                <th className="px-5 py-2 font-medium text-end">{t.time}</th>
              </tr>
            </thead>
            <tbody>
              {summary.recent.map((visit) => (
                <tr key={visit.key} className="border-t" style={{ borderColor: "#F1EEE9" }}>
                  <td className="px-5 py-2.5 text-[#1C1917] truncate max-w-[260px]">
                    {visit.name}
                  </td>
                  <td className="px-5 py-2.5 text-end tabular-nums text-[#6B665F]">
                    {whenLabel(visit.when, lang)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <p className="text-[11px] leading-relaxed text-[#8C8780]">
        {t.note}
        {summary.capped ? ` ${t.capped}` : ""}
      </p>
    </div>
  );
}
