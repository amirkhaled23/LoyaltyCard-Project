"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { shiftKey, type Summary } from "@/lib/analytics";

const ACCENT = "#A8532A";
const HAIRLINE = "#E9E5DF";
const MUTED = "#57534E";

const copy = {
  en: {
    today: "Today",
    yesterday: "Yesterday",
    last7: "7 days",
    last30: "30 days",
    all: "All time",
    totalCustomers: "Total customers",
    activeCards: "Customers who visited",
    scansToday: "Scans today",
    visitsToday: "Visits today",
    rewardsRedeemed: "Rewards redeemed",
    vsPrevious: "vs previous",
    noChange: "no change",
    activity: "Live activity",
    noActivity: "Nothing yet in this period.",
    earnedStamp: "earned a stamp",
    earnedPoints: "earned points",
    redeemed: "redeemed a reward",
    program: "Program",
    balance: "Average balance",
    members: "members",
    toGo: (n: number, unit: string) => `${n} ${unit} to the next reward`,
    ready: "ready for a reward",
    pointsUnit: "points",
    stampsUnit: "stamps",
    customers: "Customers in this period",
    name: "Customer",
    phone: "Mobile",
    visits: "Visits",
    type: "Type",
    back: "came back",
    first: "first visit",
    empty: "No visits in this period.",
    note: "Counted from your own visit log. A customer who comes twice in one day counts once that day.",
    capped: "Your history is long, so the oldest visits were not read for this page.",
  },
  ar: {
    today: "النهاردة",
    yesterday: "امبارح",
    last7: "٧ أيام",
    last30: "٣٠ يوم",
    all: "من الأول",
    totalCustomers: "إجمالي العملاء",
    activeCards: "عملاء زاروا",
    scansToday: "مسح النهاردة",
    visitsToday: "زيارات النهاردة",
    rewardsRedeemed: "مكافآت اتاخدت",
    vsPrevious: "عن اللي قبلها",
    noChange: "زي ما هو",
    activity: "آخر اللي حصل",
    noActivity: "مفيش حاجة في الفترة دي.",
    earnedStamp: "خد ختم",
    earnedPoints: "خد نقاط",
    redeemed: "خد مكافأة",
    program: "البرنامج",
    balance: "متوسط الرصيد",
    members: "عميل",
    toGo: (n: number, unit: string) => `فاضل ${n} ${unit} للمكافأة الجاية`,
    ready: "جاهز لمكافأة",
    pointsUnit: "نقطة",
    stampsUnit: "ختم",
    customers: "عملاء الفترة دي",
    name: "العميل",
    phone: "الموبايل",
    visits: "زيارات",
    type: "النوع",
    back: "رجع تاني",
    first: "أول زيارة",
    empty: "مفيش زيارات في الفترة دي.",
    note: "محسوبة من سجل الزيارات بتاعك. العميل اللي بيجي مرتين في يوم بيتحسب مرة واحدة.",
    capped: "تاريخك طويل، فالزيارات القديم خالص ماتقريتش للصفحة دي.",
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

/** "3 minutes ago", in the shop's own words. */
function ago(iso: string, lang: "en" | "ar"): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "";
  const minutes = Math.max(0, Math.round((Date.now() - then) / 60000));
  const ar = lang === "ar";
  if (minutes < 1) return ar ? "الآن" : "just now";
  if (minutes < 60) return ar ? `قبل ${minutes} دقيقة` : `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return ar ? `قبل ${hours} ساعة` : `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return ar ? "امبارح" : "yesterday";
  if (days < 30) return ar ? `قبل ${days} يوم` : `${days} d ago`;
  return dateLabel(iso.slice(0, 10), lang);
}

function phoneLabel(phone: string | null): string {
  const raw = (phone || "").replace(/[^\d]/g, "");
  if (!raw) return "";
  if (raw.startsWith("20") && raw.length === 12) return `0${raw.slice(2)}`;
  return raw;
}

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

/** The small percent beside a figure. Green up, red down, grey flat. */
function Delta({ value, label }: { value: number | null; label: string }) {
  // No previous figure means no percentage: an empty space reads better than a
  // label where a number should be.
  if (value === null) return null;
  return (
    <span
      className="text-[12px] font-semibold tabular-nums"
      style={{ color: value > 0 ? "#1F7A4D" : value < 0 ? "#B4342A" : MUTED }}
    >
      {value > 0 ? "+" : ""}
      {value}%
    </span>
  );
}

function percent(now: number, before: number): number | null {
  if (before <= 0) return null;
  return Math.round(((now - before) / before) * 100);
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
  const unit = summary.program === "points" ? t.pointsUnit : t.stampsUnit;
  const remaining = Math.max(0, summary.programTarget - summary.averageBalance);
  const progress = Math.min(
    100,
    Math.round((summary.averageBalance / Math.max(1, summary.programTarget)) * 100)
  );

  const kpis = [
    {
      label: t.totalCustomers,
      value: summary.totalMembers,
      delta: null as number | null,
      hint: `${summary.newMembers} ${lang === "ar" ? "جديد" : "new"}`,
    },
    {
      label: t.activeCards,
      value: summary.customers,
      delta: percent(summary.customers, summary.previous.customers),
      hint: t.vsPrevious,
    },
    {
      // A points shop has no scan: the staff type an amount and the member
      // earns points. The number is a count of visits either way, so it is
      // called what it is rather than what the stamp card used to call it.
      label: summary.program === "points" ? t.visitsToday : t.scansToday,
      value: summary.todayVisits,
      delta: percent(summary.todayVisits, summary.yesterdayVisits),
      hint: lang === "ar" ? "عن امبارح" : "vs yesterday",
    },
    {
      label: t.rewardsRedeemed,
      value: summary.rewardsTaken,
      delta: percent(summary.rewardsTaken, summary.previous.rewards),
      hint: t.vsPrevious,
    },
  ];

  return (
    <div className="space-y-4">
      {/* The period, kept quiet: small buttons, no card around them. */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px]" style={{ color: MUTED }}>
          {dateLabel(summary.from, lang)} – {dateLabel(summary.to, lang)}
        </p>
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
                className={`min-h-[44px] px-3 rounded-[10px] text-[13px] font-medium transition-colors disabled:opacity-60 cursor-pointer ${
                  active
                    ? "bg-[#F0EBE5] text-[#1C1917] font-semibold"
                    : "text-[#57534E] hover:text-[#1C1917] hover:bg-[#F5F2EE]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Four figures, each with its change beside it. */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="px-4 py-4">
            <Label>{kpi.label}</Label>
            <div className="mt-2 flex items-end justify-between gap-2">
              <p className="text-[30px] leading-none font-semibold tabular-nums text-[#1C1917]">
                {kpi.value}
              </p>
              <span className="mb-1 text-end">
                <Delta value={kpi.delta} label={kpi.hint} />
              </span>
            </div>
          </Card>
        ))}
      </div>

      {/* The feed, and the program beside it. */}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="overflow-hidden">
          <div className="px-5 py-3 flex items-baseline justify-between">
            <p className="text-[13px] font-semibold text-[#1C1917]">{t.activity}</p>
          </div>
          {summary.activity.length === 0 ? (
            <p className="px-5 pb-5 text-[13px]" style={{ color: MUTED }}>
              {t.noActivity}
            </p>
          ) : (
            <ul className="border-t" style={{ borderColor: HAIRLINE }}>
              {summary.activity.map((item, index) => (
                <li
                  key={item.key}
                  className="flex items-center gap-3 px-5 py-2.5"
                  style={{ borderTop: index === 0 ? "none" : `1px solid #F4F1ED` }}
                >
                  <span
                    className="shrink-0 inline-flex items-center justify-center rounded-full text-[11px] font-semibold"
                    style={{
                      width: 28,
                      height: 28,
                      backgroundColor: item.kind === "redeem" ? "#F3E7DF" : "#F1EFEB",
                      color: item.kind === "redeem" ? ACCENT : "#57534E",
                    }}
                  >
                    {item.name.trim().charAt(0) || "?"}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] text-[#1C1917]">
                    {item.name}
                    <span style={{ color: MUTED }}>
                      {" · "}
                      {(() => {
                        if (item.kind === "redeem") {
                          const spent = Math.abs(item.delta || 0);
                          if (summary.program === "points" && spent > 0) {
                            return lang === "ar"
                              ? `${t.redeemed} (-${spent} نقطة)`
                              : `${t.redeemed} (-${spent} pts)`;
                          }
                          return t.redeemed;
                        }
                        if (summary.program === "points") {
                          const pts = Math.max(1, Math.abs(item.delta || 0) || 1);
                          const egp = Math.round(pts * summary.egpPerPoint);
                          return lang === "ar"
                            ? `خد +${pts} نقطة (${egp} ج.م)`
                            : `earned +${pts} ${pts === 1 ? "pt" : "pts"} (${egp} EGP)`;
                        }
                        const n = Math.max(1, Math.abs(item.delta || 0) || 1);
                        if (lang === "ar") {
                          return n > 1 ? `خد +${n} أختام` : `خد +1 ختم`;
                        }
                        return n > 1 ? `earned +${n} stamps` : t.earnedStamp;
                      })()}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11.5px] tabular-nums" style={{ color: MUTED }}>
                    {ago(item.when, lang)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="p-4" style={{ backgroundColor: ACCENT }}>
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-white/75">
              {t.program}
            </p>
            <p className="mt-2 text-[13px] font-semibold text-white">
              {summary.program === "points"
                ? lang === "ar"
                  ? "كارت النقاط"
                  : "Points card"
                : lang === "ar"
                  ? "كارت الأختام"
                  : "Stamp card"}
            </p>
            <p className="mt-3 text-[34px] leading-none font-semibold tabular-nums text-white">
              {summary.averageBalance}
              <span className="ms-1 text-[13px] font-medium text-white/80">{unit}</span>
            </p>
            <div className="mt-3 h-1.5 rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full rounded-full bg-white"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-2 text-[12px] text-white/85">
              {remaining === 0 ? t.ready : t.toGo(remaining, unit)}
            </p>
          </div>
          <div className="px-4 py-3 flex items-center justify-between">
            <span className="text-[11.5px]" style={{ color: MUTED }}>
              {t.balance}
            </span>
            <span className="text-[12.5px] font-semibold tabular-nums text-[#1C1917]">
              {summary.averageBalance} · {summary.totalMembers} {t.members}
            </span>
          </div>
        </Card>
      </div>

      {/* The table, under the feed: the thing a shop actually works from. */}
      <Card className="overflow-hidden">
        <div className="px-5 py-3 flex items-baseline justify-between gap-3">
          <p className="text-[13px] font-semibold text-[#1C1917]">{t.customers}</p>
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
                  {t.visits}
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

      <p className="text-[11px] leading-relaxed" style={{ color: MUTED }}>
        {t.note}
        {summary.capped ? ` ${t.capped}` : ""}
      </p>
    </div>
  );
}
