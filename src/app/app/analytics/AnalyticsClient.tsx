"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { SHOP_TZ, shiftKey, type Summary } from "@/lib/analytics";

const ACCENT = "#A8532A";
const HAIRLINE = "#E9E5DF";
const MUTED = "#8A857E";

const copy = {
  en: {
    today: "Today",
    yesterday: "Yesterday",
    last7: "7 days",
    last30: "30 days",
    all: "All time",
    customers: "Customers",
    visits: "Visits",
    perCustomer: "per customer",
    vsPrevious: "vs previous period",
    newPeriod: "first period with visits",
    chart: "Customers a day",
    chartWeek: "Customers a week",
    repeat: "Came more than once",
    fourPlus: "Came 4+ times",
    completed: "Cards completed",
    rewards: "Rewards taken",
    newMembers: "New customers",
    onFile: "Customers on file",
    oneAway: "One stamp from a reward",
    lapsed: "Away 21+ days",
    afterNudge: "Back after a message",
    tableTitle: "Customers in this period",
    name: "Customer",
    phone: "Mobile",
    visitsCol: "Visits",
    type: "Type",
    back: "came back",
    first: "first visit",
    empty: "No visits in this period.",
    recentTitle: "Latest visits",
    time: "When",
    note: "Counted from your own visit log. A customer who comes twice in one day counts once that day.",
    capped: "Your history is long, so the oldest visits were not read for this page.",
  },
  ar: {
    today: "النهاردة",
    yesterday: "امبارح",
    last7: "٧ أيام",
    last30: "٣٠ يوم",
    all: "من الأول",
    customers: "عميل",
    visits: "زيارة",
    perCustomer: "لكل عميل",
    vsPrevious: "عن الفترة اللي قبلها",
    newPeriod: "أول فترة فيها زيارات",
    chart: "العملاء في اليوم",
    chartWeek: "العملاء في الأسبوع",
    repeat: "زاروا أكتر من مرة",
    fourPlus: "زاروا ٤+ مرات",
    completed: "كمّلوا الكارت",
    rewards: "خدوا مكافأة",
    newMembers: "عملاء جداد",
    onFile: "عملاء عندك",
    oneAway: "فاضلهم ختم",
    lapsed: "غايبين ٢١+ يوم",
    afterNudge: "رجعوا بعد رسالة",
    tableTitle: "عملاء الفترة دي",
    name: "العميل",
    phone: "الموبايل",
    visitsCol: "زيارات",
    type: "النوع",
    back: "رجع تاني",
    first: "أول زيارة",
    empty: "مفيش زيارات في الفترة دي.",
    recentTitle: "آخر الزيارات",
    time: "الوقت",
    note: "محسوبة من سجل الزيارات بتاعك. العميل اللي بيجي مرتين في يوم بيتحسب مرة واحدة.",
    capped: "تاريخك طويل، فالزيارات القديم خالص ماتقريتش للصفحة دي.",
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
      className={`bg-white rounded-[14px] border ${className}`}
      style={{ borderColor: HAIRLINE }}
    >
      {children}
    </section>
  );
}

/** One size for every small label on the page, one size for every figure. */
function Label({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="text-[11px] font-medium uppercase tracking-[0.08em]"
      style={{ color: MUTED }}
    >
      {children}
    </p>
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

  const presets = [
    { key: "today", label: t.today, from: today, to: today },
    { key: "yesterday", label: t.yesterday, from: shiftKey(today, -1), to: shiftKey(today, -1) },
    { key: "week", label: t.last7, from: shiftKey(today, -6), to: today },
    { key: "month", label: t.last30, from: shiftKey(today, -29), to: today },
    { key: "all", label: t.all, from: joinKey, to: today },
  ];
  const activePreset = presets.find((p) => p.from === summary.from && p.to === summary.to);

  const prev = summary.previous;
  const delta =
    prev.customers > 0
      ? Math.round(((summary.customers - prev.customers) / prev.customers) * 100)
      : null;
  const max = Math.max(1, ...summary.series.map((point) => point.customers));
  const dense = summary.series.length > 14;
  const repeatTotal = summary.buckets.twice + summary.buckets.fourPlus;
  const rangeText = `${dateLabel(summary.from, lang)} – ${dateLabel(summary.to, lang)} · ${daysWord(summary.days, lang)}`;

  const tiles = [
    { label: t.repeat, value: String(repeatTotal) },
    { label: t.fourPlus, value: String(summary.buckets.fourPlus) },
    { label: t.completed, value: String(summary.completedCards) },
    { label: t.rewards, value: String(summary.rewardsTaken) },
    { label: t.oneAway, value: String(summary.oneAway) },
    { label: t.lapsed, value: String(summary.lapsed) },
    { label: t.afterNudge, value: String(summary.cameBackAfterNudge) },
    { label: t.newMembers, value: String(summary.newMembers) },
    { label: t.onFile, value: String(summary.totalMembers) },
  ];

  return (
    <div className="space-y-4">
      {/* Period: one line, presets and the exact dates together. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          {presets.map((preset) => {
            const active = activePreset?.key === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                disabled={busy}
                onClick={() => go(preset.from, preset.to)}
                aria-pressed={active}
                className={`h-[32px] px-2.5 rounded-[8px] text-[12.5px] font-medium transition-colors disabled:opacity-60 ${
                  active
                    ? "bg-[#F0EBE5] text-[#1C1917]"
                    : "text-[#6B665F] hover:text-[#1C1917] hover:bg-[#F5F2EE]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1.5">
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
            aria-label="from"
            className="h-[32px] px-2 rounded-[8px] border bg-white text-[12.5px] tabular-nums text-[#1C1917]"
            style={{ borderColor: HAIRLINE }}
          />
          <span style={{ color: MUTED }}>–</span>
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
            aria-label="to"
            className="h-[32px] px-2 rounded-[8px] border bg-white text-[12.5px] tabular-nums text-[#1C1917]"
            style={{ borderColor: HAIRLINE }}
          />
        </div>
      </div>

      {/* The page's focal card: one big number, its change, and the chart
          filling the rest of the same card. */}
      <Card className="grid grid-cols-1 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <div className="p-5 flex flex-col justify-between gap-4">
          <div>
            <Label>{t.customers}</Label>
            <div className="flex items-end gap-2.5 mt-2">
              <p
                className="font-display font-semibold leading-none tabular-nums"
                style={{ fontSize: 56, color: "#1C1917" }}
              >
                {summary.customers}
              </p>
              {delta !== null && (
                <span
                  className="mb-1.5 text-[12.5px] font-semibold tabular-nums"
                  style={{ color: delta >= 0 ? "#1F7A4D" : "#B4342A" }}
                >
                  {delta >= 0 ? "+" : ""}
                  {delta}%
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[12px]" style={{ color: MUTED }}>
              {delta === null
                ? t.newPeriod
                : `${t.vsPrevious} · ${prev.customers}`}
            </p>
          </div>
          <div className="flex items-end gap-6">
            <div>
              <Label>{t.visits}</Label>
              <p className="mt-1 text-[15px] font-semibold tabular-nums text-[#1C1917]">
                {summary.visits}
              </p>
            </div>
            <div>
              <Label>{t.perCustomer}</Label>
              <p className="mt-1 text-[15px] font-semibold tabular-nums text-[#1C1917]">
                {summary.averageVisits.toFixed(1)}
              </p>
            </div>
            <div>
              <Label>{t.time}</Label>
              <p className="mt-1 text-[15px] font-semibold text-[#1C1917]">
                {daysWord(summary.days, lang)}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 border-t lg:border-t-0 lg:border-s" style={{ borderColor: HAIRLINE }}>
          <div className="flex items-baseline justify-between">
            <Label>{summary.granularity === "day" ? t.chart : t.chartWeek}</Label>
            <span className="text-[11px]" style={{ color: MUTED }}>
              {rangeText}
            </span>
          </div>
          {summary.series.length === 0 ? (
            <p className="mt-6 text-[13px]" style={{ color: MUTED }}>
              {t.empty}
            </p>
          ) : (
            <div className="mt-4">
              <div className="relative flex items-end gap-1 h-[168px]" style={{ borderBottom: `1px solid ${HAIRLINE}` }}>
                <div
                  className="absolute inset-x-0 top-0 h-px"
                  style={{ backgroundColor: "#F4F1ED" }}
                  aria-hidden="true"
                />
                {summary.series.map((point) => {
                  const height = Math.round((point.customers / max) * 148);
                  return (
                    <div
                      key={point.key}
                      className="relative flex-1 min-w-[6px] flex items-end justify-center h-full"
                      title={`${dateLabel(point.key, lang)}: ${point.customers}`}
                    >
                      <div
                        className="w-full rounded-t-[3px]"
                        style={{
                          height: Math.max(point.customers > 0 ? 4 : 1, height),
                          backgroundColor: point.customers > 0 ? ACCENT : "#EBE7E1",
                        }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-1.5 flex gap-1">
                {summary.series.map((point, index) => {
                  const show = !dense || index % Math.ceil(summary.series.length / 8) === 0;
                  return (
                    <div key={point.key} className="flex-1 min-w-[6px] text-center">
                      {show && (
                        <span className="text-[10px]" style={{ color: MUTED }}>
                          {summary.granularity === "day"
                            ? weekdayLabel(point.key, lang)
                            : dateLabel(point.key, lang)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Nine numbers, same card, same rhythm, one size each. */}
      <Card className="grid grid-cols-3 lg:grid-cols-9">
        {tiles.map((tile, index) => (
          <div
            key={tile.label}
            className="px-4 py-3.5"
            style={{
              borderInlineStart: index % 3 === 0 ? "none" : `1px solid #F2EFEA`,
              borderTop: index >= 3 ? `1px solid #F2EFEA` : "none",
            }}
          >
            <Label>{tile.label}</Label>
            <p className="mt-1.5 text-[19px] font-semibold leading-none tabular-nums text-[#1C1917]">
              {tile.value}
            </p>
          </div>
        ))}
      </Card>

      {/* Customers, as a table: header row, striped body, numbers right. */}
      <Card className="overflow-hidden">
        <div className="px-5 py-3 flex items-baseline justify-between gap-3">
          <p className="text-[13px] font-semibold text-[#1C1917]">{t.tableTitle}</p>
          {summary.rangeCustomers.length > 0 && (
            <span className="text-[11px]" style={{ color: MUTED }}>
              {summary.cameBackCount} {t.back}
            </span>
          )}
        </div>
        {summary.rangeCustomers.length === 0 ? (
          <p className="px-5 pb-5 text-[13px]" style={{ color: MUTED }}>
            {t.empty}
          </p>
        ) : (
          <table className="w-full text-[13px] border-t" style={{ borderColor: HAIRLINE }}>
            <thead>
              <tr style={{ backgroundColor: "#FAF8F6" }}>
                <th className="px-5 py-2 text-start text-[11px] font-medium uppercase tracking-[0.06em]" style={{ color: MUTED }}>
                  {t.name}
                </th>
                <th className="px-3 py-2 text-start text-[11px] font-medium uppercase tracking-[0.06em]" style={{ color: MUTED }}>
                  {t.phone}
                </th>
                <th className="px-3 py-2 text-end text-[11px] font-medium uppercase tracking-[0.06em]" style={{ color: MUTED }}>
                  {t.visitsCol}
                </th>
                <th className="px-5 py-2 text-end text-[11px] font-medium uppercase tracking-[0.06em]" style={{ color: MUTED }}>
                  {t.type}
                </th>
              </tr>
            </thead>
            <tbody>
              {summary.rangeCustomers.slice(0, 40).map((customer, index) => (
                <tr
                  key={customer.id}
                  style={{
                    borderTop: `1px solid #F4F1ED`,
                    backgroundColor: index % 2 === 1 ? "#FCFBFA" : "#FFFFFF",
                  }}
                >
                  <td className="px-5 py-2.5 font-medium text-[#1C1917] truncate max-w-[240px]">
                    {customer.name}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums" style={{ color: "#6B665F" }} dir="ltr">
                    {phoneLabel(customer.phone)}
                  </td>
                  <td className="px-3 py-2.5 text-end tabular-nums font-semibold text-[#1C1917]">
                    {customer.visits}
                  </td>
                  <td className="px-5 py-2.5 text-end text-[11px]" style={{ color: MUTED }}>
                    {customer.cameBack ? t.back : t.first}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* Latest visits, same table rhythm. */}
      <Card className="overflow-hidden">
        <p className="px-5 py-3 text-[13px] font-semibold text-[#1C1917]">{t.recentTitle}</p>
        {summary.recent.length === 0 ? (
          <p className="px-5 pb-5 text-[13px]" style={{ color: MUTED }}>
            {t.empty}
          </p>
        ) : (
          <table className="w-full text-[13px] border-t" style={{ borderColor: HAIRLINE }}>
            <tbody>
              {summary.recent.map((visit, index) => (
                <tr
                  key={visit.key}
                  style={{
                    borderTop: index === 0 ? "none" : `1px solid #F4F1ED`,
                    backgroundColor: index % 2 === 1 ? "#FCFBFA" : "#FFFFFF",
                  }}
                >
                  <td className="px-5 py-2 text-[#1C1917] truncate max-w-[280px]">{visit.name}</td>
                  <td className="px-5 py-2 text-end tabular-nums" style={{ color: "#6B665F" }}>
                    {whenLabel(visit.when, lang)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <p className="text-[11px] leading-relaxed" style={{ color: MUTED }}>
        {t.note}
        {summary.capped ? ` ${t.capped}` : ""}
      </p>
    </div>
  );
}
