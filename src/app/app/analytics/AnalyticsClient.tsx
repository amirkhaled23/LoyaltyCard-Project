"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n";
import {
  shiftKey,
  type AnalyticsMetric,
  type CardFilter,
  type Summary,
} from "@/lib/analytics";
import {
  cleanWhatsappDigits,
  type PrivateFeedbackItem,
} from "@/lib/shop-extras";

const ACCENT = "#A8532A";
const INK = "#1C1917";
const HAIRLINE = "#E9E5DF";
const MUTED = "#57534E";
const AR_LOCALE = "ar-EG-u-nu-latn";

const copy = {
  en: {
    pageTitle: "Analytics — Seal",
    rangeLabel: "Date range",
    from: "From",
    to: "To",
    today: "Today",
    last7: "7D",
    last30: "30D",
    last90: "90D",
    all: "All",
    cardLabel: "Card",
    allCards: "All cards",
    stampCard: "Stamp card",
    pointsCard: "Points card",
    metricLabel: "Metric",
    metricVisits: "Visits",
    metricNew: "New customers",
    metricEarnedStamps: "Stamps issued",
    metricEarnedPoints: "Points issued",
    metricEarnedMixed: "Issued",
    metricRewards: "Rewards",
    visitsSub: (repeat: number, todayN: number) =>
      `${repeat}% repeat · Today: ${todayN}`,
    newSub: (total: number) => `${total} total customers`,
    issuedSubAvg: (avg: number, target: number) => `Avg balance ${avg} / ${target}`,
    issuedSubEgp: (egp: number) => `≈ ${egp.toLocaleString("en-US")} EGP spend`,
    rewardsSub: (ready: number) => `${ready} ready to redeem`,
    daily: "Daily",
    weekly: "Weekly",
    total: "Total",
    peak: "Peak",
    average: "Avg",
    chartEmpty: "No activity recorded in this period yet.",
    openStaff: "Open staff screen",
    customersLabel: (n: number) => `${n} ${n === 1 ? "customer" : "customers"}`,
    funnelTitle: "Customer journey",
    funnelSub: "Where your customers sit on the reward ladder right now.",
    starting: "0–24% · Starting",
    building: "25–74% · Building",
    almost: "75–99% · Almost there",
    ready: "100%+ · Reward ready",
    retentionTitle: "Returning vs first-time visits",
    returning: "Returning",
    firstTime: "First-time",
    awayLabel: "Away 21+ days",
    nearLabel: "Close to reward",
    nudgeCta: "Nudge customers",
    weekdayTitle: "Busiest days of the week",
    weekdaySub: "Distinct customer visits by Cairo weekday.",
    peakDay: (day: string) => `Peak: ${day}`,
    activityTitle: "Live activity",
    noActivity: "Nothing yet in this period.",
    earnedStamp: "earned +1 stamp",
    redeemed: "redeemed a reward",
    tableTitle: "Active customers in this period",
    tableCount: (n: number) => `${n} returning`,
    colCustomer: "Customer",
    colCard: "Card",
    colBalance: "Balance",
    colVisits: "Visits",
    colStatus: "Status",
    pillStamp: "Stamp",
    pillPoints: "Points",
    statusReturning: "Returning",
    statusFirst: "First visit",
    emptyTable: "No visits in this period.",
    footnote:
      "Each customer counts as one visit per calendar day (Africa/Cairo). Points shops show estimated EGP spend from your shop rate.",
    capped:
      "Your history is long, so the oldest events were not included on this screen.",
    daysShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  },
  ar: {
    pageTitle: "التحليلات — سيل",
    rangeLabel: "الفترة",
    from: "من",
    to: "إلى",
    today: "اليوم",
    last7: "7 أيام",
    last30: "30 يوم",
    last90: "90 يوم",
    all: "الكل",
    cardLabel: "الكارت",
    allCards: "كل الكروت",
    stampCard: "الأختام",
    pointsCard: "النقاط",
    metricLabel: "المؤشر",
    metricVisits: "الزيارات",
    metricNew: "عملاء جدد",
    metricEarnedStamps: "أختام مضافة",
    metricEarnedPoints: "نقاط مضافة",
    metricEarnedMixed: "إضافات",
    metricRewards: "مكافآت",
    visitsSub: (repeat: number, todayN: number) =>
      `${repeat}% متكررة · اليوم: ${todayN}`,
    newSub: (total: number) => `${total} إجمالي العملاء`,
    issuedSubAvg: (avg: number, target: number) => `متوسط الرصيد ${avg} / ${target}`,
    issuedSubEgp: (egp: number) => `≈ ${egp.toLocaleString("en-US")} ج.م مبيعات`,
    rewardsSub: (ready: number) => `${ready} جاهز للاستلام`,
    daily: "يومي",
    weekly: "أسبوعي",
    total: "الإجمالي",
    peak: "الأعلى",
    average: "المتوسط",
    chartEmpty: "لسه مفيش نشاط مسجل في الفترة دي.",
    openStaff: "افتح شاشة الكاشير",
    customersLabel: (n: number) => (n === 1 ? "عميل واحد" : `${n} عملاء`),
    funnelTitle: "رحلة العملاء نحو المكافأة",
    funnelSub: "توزيع عملائك حسب تقدمهم الحالي على الكارت.",
    starting: "0–24% · بداية",
    building: "25–74% · بيتقدم",
    almost: "75–99% · قريب جدًا",
    ready: "100%+ · جاهز",
    retentionTitle: "الزيارات المتكررة مقابل الأولى",
    returning: "متكررة",
    firstTime: "أول زيارة",
    awayLabel: "غابوا 21+ يوم",
    nearLabel: "قريبين من المكافأة",
    nudgeCta: "ابعت رسالة للعملاء",
    weekdayTitle: "أكثر أيام الأسبوع نشاطًا",
    weekdaySub: "عدد الزيارات الفريدة حسب اليوم بتوقيت القاهرة.",
    peakDay: (day: string) => `الذروة: ${day}`,
    activityTitle: "آخر النشاطات",
    noActivity: "مفيش نشاط في الفترة دي.",
    earnedStamp: "خد +1 ختم",
    redeemed: "استلم مكافأة",
    tableTitle: "العملاء النشطين في الفترة دي",
    tableCount: (n: number) => `${n} عميل راجع`,
    colCustomer: "العميل",
    colCard: "الكارت",
    colBalance: "الرصيد",
    colVisits: "الزيارات",
    colStatus: "الحالة",
    pillStamp: "أختام",
    pillPoints: "نقاط",
    statusReturning: "متكرر",
    statusFirst: "أول زيارة",
    emptyTable: "مفيش زيارات في الفترة دي.",
    footnote:
      "كل عميل بيتحسب زيارة واحدة في اليوم الواحد بتوقيت القاهرة. كروت النقاط بتعرض القيمة التقديرية بالجنيه.",
    capped: "السجل طويل جدًا، فأقدم الأحداث مش داخلة في الحساب.",
    daysShort: ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"],
  },
} as const;

function dateLabel(key: string, lang: "en" | "ar"): string {
  const date = new Date(`${key}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return key;
  return new Intl.DateTimeFormat(lang === "ar" ? AR_LOCALE : "en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

function shortTick(key: string, lang: "en" | "ar"): string {
  const date = new Date(`${key}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return key;
  return new Intl.DateTimeFormat(lang === "ar" ? AR_LOCALE : "en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

function ago(iso: string, lang: "en" | "ar"): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "";
  const minutes = Math.max(0, Math.round((Date.now() - then) / 60000));
  const ar = lang === "ar";
  if (minutes < 1) return ar ? "الآن" : "just now";
  if (minutes < 60) return ar ? `قبل ${minutes} د` : `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return ar ? `قبل ${hours} س` : `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return ar ? "امبارح" : "yesterday";
  if (days < 30) return ar ? `قبل ${days} يوم` : `${days}d ago`;
  return dateLabel(iso.slice(0, 10), lang);
}

function percent(now: number, before: number): number | null {
  if (before <= 0) return null;
  return Math.round(((now - before) / before) * 100);
}

function Delta({ value }: { value: number | null }) {
  if (value === null) return null;
  const tone =
    value > 0
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : value < 0
      ? "bg-red-50 text-[#B4342A] border-red-200"
      : "bg-stone-100 text-[#57534E] border-stone-200";
  return (
    <span
      dir="ltr"
      className={`inline-flex items-center px-1.5 py-0.5 rounded-full border text-[11px] font-semibold tabular-nums ${tone}`}
    >
      {value > 0 ? `+${value}%` : `${value}%`}
    </span>
  );
}

function niceMax(rawMax: number): number {
  if (rawMax <= 4) return Math.max(4, rawMax);
  const step = Math.ceil(rawMax / 4);
  return step * 4;
}

export function AnalyticsClient({
  summary,
  joinKey,
  today,
  initialMetric = "visits",
  shopName,
  shopBase,
  initialAvgCheckEgp = 150,
  initialFeedback = [],
}: {
  summary: Summary;
  joinKey: string;
  today: string;
  initialMetric?: AnalyticsMetric;
  shopName?: string;
  shopBase: {
    id: string;
    name: string;
    slug: string;
    brand_color: string;
    logo_url: string | null;
    reward_target: number;
    reward_label: string;
  };
  initialAvgCheckEgp?: number;
  initialFeedback?: PrivateFeedbackItem[];
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang];
  const [busy, setBusy] = useState(false);
  const [viewTab, setViewTab] = useState<"overview" | "team" | "customers">("overview");
  const [metric, setMetric] = useState<AnalyticsMetric>(initialMetric);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [avgCheckInput, setAvgCheckInput] = useState(String(initialAvgCheckEgp));
  const [savedAvgCheck, setSavedAvgCheck] = useState(initialAvgCheckEgp);
  const [roiSaving, setRoiSaving] = useState(false);
  const [roiMsg, setRoiMsg] = useState<string | null>(null);
  const [feedbackItems, setFeedbackItems] = useState<PrivateFeedbackItem[]>(initialFeedback);
  const [fbBusyId, setFbBusyId] = useState<string | null>(null);

  const avgCheckEgp = Math.max(
    10,
    Math.min(50000, Math.round(Number(avgCheckInput) || savedAvgCheck || 150))
  );
  const returningRevenueEgp = summary.returningVisits * avgCheckEgp;
  const totalRevenueEgp = summary.visits * avgCheckEgp;
  const unresolvedFeedbackCount = feedbackItems.filter((i) => !i.resolved).length;

  async function saveAvgCheck() {
    setRoiSaving(true);
    setRoiMsg(null);
    const cleanVal = avgCheckEgp;
    setAvgCheckInput(String(cleanVal));
    try {
      const res = await fetch("/api/owner/shop", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...shopBase,
          logo_url: shopBase.logo_url || "",
          roiAvgCheckEgp: cleanVal,
        }),
      });
      if (!res.ok) {
        setRoiMsg(lang === "ar" ? "تعذر الحفظ" : "Could not save");
        return;
      }
      setSavedAvgCheck(cleanVal);
      setRoiMsg(lang === "ar" ? "اتحفظ ✓" : "Saved ✓");
      setTimeout(() => setRoiMsg(null), 2000);
    } catch {
      setRoiMsg(lang === "ar" ? "خطأ اتصال" : "Network error");
    } finally {
      setRoiSaving(false);
    }
  }

  async function toggleFeedbackResolved(item: PrivateFeedbackItem) {
    setFbBusyId(item.id);
    const nextResolved = !item.resolved;
    try {
      const res = await fetch("/api/owner/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId: shopBase.id,
          feedbackId: item.id,
          resolved: nextResolved,
        }),
      });
      if (res.ok) {
        setFeedbackItems((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, resolved: nextResolved } : f))
        );
      }
    } finally {
      setFbBusyId(null);
    }
  }

  useEffect(() => {
    setBusy(false);
    setSelectedIndex(null);
  }, [summary.from, summary.to, summary.activeCardFilter]);

  useEffect(() => {
    document.title = t.pageTitle;
  }, [t.pageTitle]);

  function navigate(nextFrom: string, nextTo: string, nextCard: CardFilter = summary.activeCardFilter) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextFrom) || !/^\d{4}-\d{2}-\d{2}$/.test(nextTo)) {
      return;
    }
    const params = new URLSearchParams();
    params.set("from", nextFrom);
    params.set("to", nextTo);
    if (nextCard !== "all") params.set("card", nextCard);
    if (metric !== "visits") params.set("metric", metric);
    setBusy(true);
    router.push(`/app/analytics?${params.toString()}`);
  }

  function selectMetric(nextMetric: AnalyticsMetric) {
    setMetric(nextMetric);
    setSelectedIndex(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (nextMetric === "visits") url.searchParams.delete("metric");
      else url.searchParams.set("metric", nextMetric);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  }

  const presets = [
    { key: "today", label: t.today, from: today, to: today },
    { key: "7d", label: t.last7, from: shiftKey(today, -6), to: today },
    { key: "30d", label: t.last30, from: shiftKey(today, -29), to: today },
    { key: "90d", label: t.last90, from: shiftKey(today, -89), to: today },
    { key: "all", label: t.all, from: joinKey, to: today },
  ];

  const activePreset = presets.find(
    (p) => p.from === summary.from && p.to === summary.to
  );

  const earnedLabel =
    summary.activeCardFilter === "points"
      ? t.metricEarnedPoints
      : summary.activeCardFilter === "stamps"
      ? t.metricEarnedStamps
      : summary.cardCounts.points > 0 && summary.cardCounts.stamps > 0
      ? t.metricEarnedMixed
      : summary.program === "points"
      ? t.metricEarnedPoints
      : t.metricEarnedStamps;

  const kpis: {
    key: AnalyticsMetric;
    label: string;
    value: number;
    delta: number | null;
    sub: string;
  }[] = [
    {
      key: "visits",
      label: t.metricVisits,
      value: summary.visits,
      delta: percent(summary.visits, summary.previous.visits),
      sub: t.visitsSub(summary.repeatRate, summary.todayVisits),
    },
    {
      key: "newMembers",
      label: t.metricNew,
      value: summary.newMembers,
      delta: percent(summary.newMembers, summary.previous.newMembers),
      sub: t.newSub(summary.totalMembers),
    },
    {
      key: "earned",
      label: earnedLabel,
      value: summary.issued,
      delta: percent(summary.issued, summary.previous.issued),
      sub:
        summary.activeCardFilter === "points" ||
        (summary.activeCardFilter === "all" &&
          summary.program === "points" &&
          summary.cardCounts.stamps === 0)
          ? t.issuedSubEgp(Math.round(summary.issued * summary.egpPerPoint))
          : t.issuedSubAvg(summary.averageBalance, summary.programTarget),
    },
    {
      key: "rewards",
      label: t.metricRewards,
      value: summary.rewardsTaken,
      delta: percent(summary.rewardsTaken, summary.previous.rewards),
      sub: t.rewardsSub(summary.progressBuckets.ready),
    },
  ];

  const metricLabel =
    metric === "visits"
      ? t.metricVisits
      : metric === "newMembers"
      ? t.metricNew
      : metric === "earned"
      ? earnedLabel
      : t.metricRewards;

  const values = useMemo(() => {
    return summary.series.map((p) => {
      if (metric === "newMembers") return p.newMembers;
      if (metric === "earned") return p.earned;
      if (metric === "rewards") return p.rewards;
      return p.visits;
    });
  }, [summary.series, metric]);

  const seriesTotal = values.reduce((s, n) => s + n, 0);
  const rawMax = values.reduce((m, n) => Math.max(m, n), 0);
  const seriesAvg =
    values.length > 0 ? Math.round((seriesTotal / values.length) * 10) / 10 : 0;
  const chartMax = niceMax(rawMax);
  const activePointIndex =
    selectedIndex !== null && selectedIndex < summary.series.length
      ? selectedIndex
      : null;
  const activePoint =
    activePointIndex !== null ? summary.series[activePointIndex] : null;
  const activePointValue =
    activePointIndex !== null ? values[activePointIndex] : 0;

  // SVG chart dimensions
  const svgW = 720;
  const svgH = 220;
  const padL = 36;
  const padR = 14;
  const padT = 18;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const barCount = Math.max(1, summary.series.length);
  const slotW = plotW / barCount;
  const barW = Math.max(4, Math.min(34, slotW * 0.66));
  const maxTicks = 6;
  const tickStep = Math.max(1, Math.ceil(barCount / maxTicks));

  // Weekday bar chart
  const weekdayMax = summary.weekdayVisits.reduce(
    (m, d) => Math.max(m, d.visits),
    0
  );
  const peakWeekday =
    weekdayMax > 0
      ? summary.weekdayVisits.reduce((best, cur) =>
          cur.visits > best.visits ? cur : best
        )
      : null;

  // Funnel rows
  const totalFunnel = Math.max(1, summary.totalMembers);
  const funnelRows = [
    {
      label: t.starting,
      count: summary.progressBuckets.starting,
      color: "#D6CEC3",
    },
    {
      label: t.building,
      count: summary.progressBuckets.building,
      color: "#C98963",
    },
    {
      label: t.almost,
      count: summary.progressBuckets.almost,
      color: ACCENT,
    },
    {
      label: t.ready,
      count: summary.progressBuckets.ready,
      color: "#1F7A4D",
    },
  ];

  const totalSplitVisits = summary.returningVisits + summary.firstTimeVisits;
  const returningPct =
    totalSplitVisits > 0
      ? Math.round((summary.returningVisits / totalSplitVisits) * 100)
      : 0;

  return (
    <div className="space-y-5 pb-10">
      {/* Obvious Customisation Toolbar */}
      <section
        aria-label={lang === "ar" ? "تخصيص التحليلات" : "Analytics filters"}
        className="bg-white rounded-[18px] border p-4 sm:p-5 space-y-4"
        style={{ borderColor: HAIRLINE }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="text-[11px] font-bold uppercase tracking-[0.08em]"
                style={{ color: MUTED }}
              >
                {t.rangeLabel}
              </span>
              {shopName && (
                <span className="text-[12px] font-medium text-[#1C1917]">
                  · {shopName}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {presets.map((preset) => {
                const active = activePreset?.key === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    disabled={busy}
                    aria-pressed={active}
                    onClick={() => navigate(preset.from, preset.to)}
                    className={`min-h-[44px] px-3.5 rounded-[11px] text-[13px] font-semibold border transition-colors cursor-pointer disabled:opacity-60 ${
                      active
                        ? "bg-[#1C1917] text-white border-[#1C1917]"
                        : "bg-[#FBF8F4] text-[#57534E] border-[#EAE4DC] hover:text-[#1C1917]"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-end">
            <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#57534E]">
              <span>{t.from}</span>
              <input
                type="date"
                dir="ltr"
                max={summary.to}
                value={summary.from}
                disabled={busy}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val) navigate(val, summary.to);
                }}
                className="min-h-[44px] px-2.5 rounded-[11px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px] font-medium text-[#1C1917] tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#57534E]">
              <span>{t.to}</span>
              <input
                type="date"
                dir="ltr"
                min={summary.from}
                max={today}
                value={summary.to}
                disabled={busy}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val) navigate(summary.from, val);
                }}
                className="min-h-[44px] px-2.5 rounded-[11px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px] font-medium text-[#1C1917] tabular-nums"
              />
            </label>
          </div>
        </div>

        {summary.cardCounts.stamps > 0 && summary.cardCounts.points > 0 && (
          <div className="pt-3 border-t border-[#F0ECE6] space-y-1.5">
            <span
              className="block text-[11px] font-bold uppercase tracking-[0.08em]"
              style={{ color: MUTED }}
            >
              {t.cardLabel}
            </span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.cardLabel}>
              {(
                [
                  ["all", `${t.allCards} (${summary.cardCounts.all})`],
                  ["stamps", `${t.stampCard} (${summary.cardCounts.stamps})`],
                  ["points", `${t.pointsCard} (${summary.cardCounts.points})`],
                ] as const
              ).map(([key, label]) => {
                const active = summary.activeCardFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={busy}
                    aria-pressed={active}
                    onClick={() => navigate(summary.from, summary.to, key)}
                    className={`min-h-[40px] px-3 rounded-[10px] text-[12.5px] font-semibold border transition-colors cursor-pointer disabled:opacity-60 ${
                      active
                        ? "bg-[#1C1917] text-white border-[#1C1917]"
                        : "bg-white text-[#57534E] border-[#EAE4DC] hover:text-[#1C1917]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Clean 3-tab analytics switcher */}
      <div
        role="tablist"
        aria-label={lang === "ar" ? "أقسام التحليلات" : "Analytics views"}
        className="inline-flex flex-wrap gap-1.5 p-1 rounded-[14px] bg-[#EFEAE2] border border-[#E5DDD2]"
      >
        {(
          [
            { key: "overview" as const, label: lang === "ar" ? "نظرة عامة" : "Overview" },
            {
              key: "team" as const,
              label: lang === "ar" ? "الفروع والفريق" : "Branches & team",
              badge: summary.fraudAlerts.length > 0 ? summary.fraudAlerts.length : undefined,
            },
            {
              key: "customers" as const,
              label: lang === "ar" ? "العملاء والتقييمات" : "Customers & reviews",
              badge: unresolvedFeedbackCount > 0 ? unresolvedFeedbackCount : undefined,
            },
          ]
        ).map((item) => {
          const active = viewTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setViewTab(item.key)}
              className={`min-h-[40px] px-4 rounded-[10px] text-[13.5px] font-semibold inline-flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
                active
                  ? "bg-white text-[#1C1917] shadow-sm"
                  : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {viewTab === "overview" && (<>
      {/* EGP ROI Hero Card */}
      <section
        className="rounded-[20px] p-5 sm:p-6 text-white space-y-4 shadow-sm"
        style={{
          background: "linear-gradient(135deg, #1C1917 0%, #3A251B 100%)",
          border: "1px solid #4A3124",
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/12 text-[11px] font-bold tracking-[0.06em] uppercase text-[#F7D98C]">
              {lang === "ar" ? "العائد بالجنيه المصري 💰" : "Estimated ROI (EGP) 💰"}
            </span>
            <h2 className="font-display text-[22px] sm:text-[26px] font-bold leading-snug">
              {lang === "ar" ? (
                <>
                  سيل جابلك{" "}
                  <span className="text-[#F7D98C] tabular-nums">
                    {summary.returningVisits.toLocaleString("en-US")} زيارة راجعة
                  </span>{" "}
                  في الفترة دي ≈{" "}
                  <span className="text-[#7BE0A8] tabular-nums">
                    {returningRevenueEgp.toLocaleString("en-US")} ج.م
                  </span>{" "}
                  مبيعات راجعة
                </>
              ) : (
                <>
                  Seal drove{" "}
                  <span className="text-[#F7D98C] tabular-nums">
                    {summary.returningVisits.toLocaleString("en-US")} returning visits
                  </span>{" "}
                  ≈{" "}
                  <span className="text-[#7BE0A8] tabular-nums">
                    {returningRevenueEgp.toLocaleString("en-US")} EGP
                  </span>{" "}
                  in repeat sales
                </>
              )}
            </h2>
            <p className="text-[12.5px] text-white/75 tabular-nums">
              {lang === "ar"
                ? `إجمالي قيمة زيارات الولاء (${summary.visits.toLocaleString("en-US")} زيارة): ≈ ${totalRevenueEgp.toLocaleString("en-US")} ج.م`
                : `Total loyalty visit value (${summary.visits.toLocaleString("en-US")} visits): ≈ ${totalRevenueEgp.toLocaleString("en-US")} EGP`}
            </p>
          </div>

          <div className="rounded-[14px] bg-white/10 border border-white/15 p-3.5 shrink-0 space-y-2">
            <label
              htmlFor="roi-avg-check"
              className="block text-[11.5px] font-semibold text-white/85"
            >
              {lang === "ar" ? "متوسط سعر الفاتورة (ج.م)" : "Avg. ticket (EGP)"}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="roi-avg-check"
                type="number"
                min={10}
                max={50000}
                dir="ltr"
                value={avgCheckInput}
                onChange={(e) => setAvgCheckInput(e.target.value)}
                className="w-28 h-[42px] px-3 rounded-[10px] bg-white text-[#1C1917] text-[14px] font-bold tabular-nums"
              />
              <button
                type="button"
                disabled={roiSaving}
                onClick={() => void saveAvgCheck()}
                className="h-[42px] px-4 rounded-[10px] bg-[#A8532A] hover:bg-[#934621] text-white text-[13px] font-bold cursor-pointer disabled:opacity-60"
              >
                {roiSaving
                  ? "…"
                  : lang === "ar"
                    ? "حفظ"
                    : "Save"}
              </button>
            </div>
            {roiMsg && (
              <p className="text-[11.5px] font-semibold text-[#7BE0A8]">{roiMsg}</p>
            )}
          </div>
        </div>
      </section>

      {/* Owner-first 4 KPI cards (clickable to focus chart metric) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((kpi) => {
          const active = metric === kpi.key;
          return (
            <button
              key={kpi.key}
              type="button"
              aria-pressed={active}
              onClick={() => selectMetric(kpi.key)}
              className={`text-start bg-white rounded-[16px] border p-4 transition-all cursor-pointer min-h-[112px] flex flex-col justify-between ${
                active
                  ? "border-[#A8532A] ring-1 ring-[#A8532A]/30 shadow-[0_4px_16px_rgba(168,83,42,0.08)]"
                  : "border-[#E9E5DF] hover:border-[#C9B9A6]"
              }`}
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.06em]"
                  style={{ color: active ? ACCENT : MUTED }}
                >
                  {kpi.label}
                </span>
                <Delta value={kpi.delta} />
              </div>
              <div className="mt-2">
                <p className="text-[30px] leading-none font-bold tabular-nums text-[#1C1917]">
                  {kpi.value.toLocaleString("en-US")}
                </p>
                <p className="mt-1.5 text-[11.5px] font-medium" style={{ color: MUTED }}>
                  {kpi.sub}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Primary Interactive Trend Chart */}
      <section
        className="bg-white rounded-[18px] border p-5 space-y-4"
        style={{ borderColor: HAIRLINE }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
                {metricLabel}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-[#F5F2EE] text-[11px] font-semibold text-[#57534E]">
                {summary.granularity === "week" ? t.weekly : t.daily}
              </span>
            </div>
            <p className="text-[12px] mt-0.5" style={{ color: MUTED }}>
              {dateLabel(summary.from, lang)} – {dateLabel(summary.to, lang)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <span className="px-2.5 py-1 rounded-[10px] bg-[#FBF8F4] border border-[#EAE4DC] tabular-nums">
              <span style={{ color: MUTED }}>{t.total}: </span>
              <strong className="text-[#1C1917]">{seriesTotal.toLocaleString("en-US")}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-[10px] bg-[#FBF8F4] border border-[#EAE4DC] tabular-nums">
              <span style={{ color: MUTED }}>{t.peak}: </span>
              <strong className="text-[#1C1917]">{rawMax.toLocaleString("en-US")}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-[10px] bg-[#FBF8F4] border border-[#EAE4DC] tabular-nums">
              <span style={{ color: MUTED }}>{t.average}: </span>
              <strong className="text-[#1C1917]">{seriesAvg.toLocaleString("en-US")}</strong>
            </span>
          </div>
        </div>

        {activePoint && (
          <div
            role="status"
            className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-[10px] bg-[#1C1917] text-white text-[12.5px] font-medium tabular-nums"
          >
            <span>{dateLabel(activePoint.label, lang)}</span>
            <span className="text-white/50">·</span>
            <strong>
              {activePointValue.toLocaleString("en-US")} {metricLabel}
            </strong>
            {metric === "visits" && (
              <>
                <span className="text-white/50">·</span>
                <span className="text-white/85">
                  {t.customersLabel(activePoint.customers)}
                </span>
              </>
            )}
          </div>
        )}

        {rawMax === 0 ? (
          <div className="rounded-[14px] bg-[#FBF8F4] border border-dashed border-[#DFD8CE] py-10 px-4 text-center space-y-3">
            <p className="text-[14px] font-medium" style={{ color: MUTED }}>
              {t.chartEmpty}
            </p>
            <Link
              href="/app/staff"
              className="min-h-[44px] px-4 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[13.5px] font-semibold inline-flex items-center transition-colors"
            >
              {t.openStaff}
            </Link>
          </div>
        ) : (
          <div className="w-full overflow-x-auto" dir="ltr">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full min-w-[320px] h-auto block"
              role="img"
              aria-label={`${metricLabel} chart`}
            >
              {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                const y = padT + plotH - frac * plotH;
                const val = Math.round(frac * chartMax);
                return (
                  <g key={frac}>
                    <line
                      x1={padL}
                      x2={svgW - padR}
                      y1={y}
                      y2={y}
                      stroke={frac === 0 ? "#D6CEC3" : "#EFEAE3"}
                      strokeDasharray={frac === 0 ? undefined : "3 3"}
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill={MUTED}
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {summary.series.map((point, idx) => {
                const val = values[idx];
                const xCenter = padL + idx * slotW + slotW / 2;
                const h = val > 0 ? Math.max(4, (val / chartMax) * plotH) : 0;
                const y = padT + plotH - h;
                const isPeak = val > 0 && val === rawMax;
                const isActive = activePointIndex === idx;
                const showTick =
                  idx === 0 ||
                  idx === summary.series.length - 1 ||
                  idx % tickStep === 0;
                return (
                  <g
                    key={point.key}
                    className="cursor-pointer"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() =>
                      setSelectedIndex((prev) => (prev === idx ? null : idx))
                    }
                  >
                    <rect
                      x={padL + idx * slotW}
                      y={padT}
                      width={slotW}
                      height={plotH}
                      fill={isActive ? "rgba(168,83,42,0.06)" : "transparent"}
                    />
                    {val > 0 ? (
                      <rect
                        x={xCenter - barW / 2}
                        y={y}
                        width={barW}
                        height={h}
                        rx={Math.min(6, barW / 2)}
                        fill={isActive ? INK : isPeak ? ACCENT : "#C77D55"}
                      />
                    ) : (
                      <rect
                        x={xCenter - Math.min(barW / 2, 6)}
                        y={padT + plotH - 2}
                        width={Math.min(barW, 12)}
                        height={2}
                        rx={1}
                        fill="#E5DED5"
                      />
                    )}
                    {showTick && (
                      <text
                        x={xCenter}
                        y={svgH - 10}
                        textAnchor="middle"
                        fontSize="10"
                        fill={MUTED}
                      >
                        {shortTick(point.label, lang)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </section>

      {/* 2-Column Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Customer Journey & Retention */}
        <section
          className="bg-white rounded-[18px] border p-5 space-y-5"
          style={{ borderColor: HAIRLINE }}
        >
          <div>
            <h2 className="font-display text-[16px] font-bold text-[#1C1917]">
              {t.funnelTitle}
            </h2>
            <p className="text-[12px] mt-0.5" style={{ color: MUTED }}>
              {t.funnelSub}
            </p>
          </div>

          <div className="space-y-3">
            {funnelRows.map((row) => {
              const pct =
                summary.totalMembers > 0
                  ? Math.round((row.count / totalFunnel) * 100)
                  : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="font-medium text-[#1C1917]">{row.label}</span>
                    <span className="tabular-nums font-semibold text-[#1C1917]">
                      {row.count}{" "}
                      <span className="font-normal" style={{ color: MUTED }}>
                        ({pct}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#F2EEE9] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${row.count > 0 ? Math.max(4, pct) : 0}%`,
                        backgroundColor: row.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#F0ECE6] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-bold text-[#1C1917]">
                {t.retentionTitle}
              </h3>
              <span className="text-[12px] font-semibold tabular-nums text-[#1F7A4D]">
                {returningPct}% {t.returning}
              </span>
            </div>
            <div className="h-3 rounded-full bg-[#EAE4DC] overflow-hidden flex">
              {totalSplitVisits > 0 && (
                <>
                  <div
                    className="h-full"
                    style={{
                      width: `${returningPct}%`,
                      backgroundColor: "#1F7A4D",
                    }}
                  />
                  <div
                    className="h-full"
                    style={{
                      width: `${100 - returningPct}%`,
                      backgroundColor: "#C98963",
                    }}
                  />
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <span className="tabular-nums" style={{ color: MUTED }}>
                {t.returning}: <strong className="text-[#1C1917]">{summary.returningVisits}</strong>
                {" · "}
                {t.firstTime}: <strong className="text-[#1C1917]">{summary.firstTimeVisits}</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="rounded-[12px] bg-[#FBF8F4] border border-[#EAE4DC] p-3">
                <p className="text-[11px] font-semibold" style={{ color: MUTED }}>
                  {t.nearLabel}
                </p>
                <p className="text-[22px] font-bold tabular-nums text-[#1C1917] mt-0.5">
                  {summary.oneAway}
                </p>
              </div>
              <div className="rounded-[12px] bg-[#FBF8F4] border border-[#EAE4DC] p-3">
                <p className="text-[11px] font-semibold" style={{ color: MUTED }}>
                  {t.awayLabel}
                </p>
                <p className="text-[22px] font-bold tabular-nums text-[#1C1917] mt-0.5">
                  {summary.lapsed}
                </p>
              </div>
            </div>

            <Link
              href="/app/messages"
              className="w-full min-h-[44px] px-4 rounded-[12px] border border-[#EAE4DC] bg-white hover:border-[#A8532A]/40 text-[13px] font-semibold text-[#A8532A] inline-flex items-center justify-center transition-colors"
            >
              {t.nudgeCta}
            </Link>
          </div>
        </section>

        {/* Busiest Days + Live Activity */}
        <div className="space-y-4">
          <section
            className="bg-white rounded-[18px] border p-5 space-y-4"
            style={{ borderColor: HAIRLINE }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-[16px] font-bold text-[#1C1917]">
                  {t.weekdayTitle}
                </h2>
                <p className="text-[12px] mt-0.5" style={{ color: MUTED }}>
                  {t.weekdaySub}
                </p>
              </div>
              {peakWeekday && (
                <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#A8532A]/10 text-[#8B411F] text-[11px] font-semibold">
                  {t.peakDay(t.daysShort[peakWeekday.day])}
                </span>
              )}
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-[128px] pt-2">
              {summary.weekdayVisits.map((item) => {
                const pct =
                  weekdayMax > 0 ? Math.round((item.visits / weekdayMax) * 100) : 0;
                const isPeak = item.visits > 0 && item.visits === weekdayMax;
                return (
                  <div
                    key={item.day}
                    className="flex flex-col items-center justify-end h-full gap-1.5"
                  >
                    <span className="text-[11px] font-semibold tabular-nums text-[#57534E]">
                      {item.visits}
                    </span>
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        className="w-full max-w-[34px] rounded-t-[7px] transition-all"
                        style={{
                          height: `${item.visits > 0 ? Math.max(10, pct) : 4}%`,
                          backgroundColor: isPeak
                            ? ACCENT
                            : item.visits > 0
                            ? "#D49B7B"
                            : "#ECE7E0",
                        }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-[#57534E] whitespace-nowrap">
                      {t.daysShort[item.day]}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section
            className="bg-white rounded-[18px] border overflow-hidden"
            style={{ borderColor: HAIRLINE }}
          >
            <div className="px-5 py-3.5 border-b border-[#F0ECE6]">
              <h2 className="font-display text-[15px] font-bold text-[#1C1917]">
                {t.activityTitle}
              </h2>
            </div>
            {summary.activity.length === 0 ? (
              <p className="px-5 py-5 text-[13px]" style={{ color: MUTED }}>
                {t.noActivity}
              </p>
            ) : (
              <ul className="divide-y divide-[#F4F1ED]">
                {summary.activity.slice(0, 7).map((item) => (
                  <li key={item.key}>
                    <Link
                      href={`/app/members/${item.memberId}`}
                      className="flex items-center gap-3 px-5 py-2.5 min-h-[48px] hover:bg-[#FBF8F4]/80 transition-colors"
                    >
                      <span
                        className="shrink-0 inline-flex items-center justify-center rounded-full text-[11px] font-bold"
                        style={{
                          width: 28,
                          height: 28,
                          backgroundColor:
                            item.kind === "redeem" ? "#F3E7DF" : "#F1EFEB",
                          color: item.kind === "redeem" ? ACCENT : MUTED,
                        }}
                      >
                        {item.name.trim().charAt(0) || "?"}
                      </span>
                      <span className="min-w-0 flex-1 text-[13px] text-[#1C1917] truncate">
                        <strong className="font-semibold">{item.name}</strong>
                        <span style={{ color: MUTED }}>
                          {" · "}
                          {(() => {
                            if (item.kind === "redeem") {
                              const spent = Math.abs(item.delta || 0);
                              if (item.program === "points" && spent > 0) {
                                return lang === "ar"
                                  ? `${t.redeemed} (-${spent} نقطة)`
                                  : `${t.redeemed} (-${spent} pts)`;
                              }
                              return t.redeemed;
                            }
                            if (item.program === "points") {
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
                      <span
                        className="shrink-0 text-[11.5px] tabular-nums"
                        style={{ color: MUTED }}
                      >
                        {ago(item.when, lang)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      </>)}

      {viewTab === "customers" && (<>
      {/* Active Customers Table */}
      <section
        className="bg-white rounded-[18px] border overflow-hidden"
        style={{ borderColor: HAIRLINE }}
      >
        <div className="px-5 py-3.5 flex items-baseline justify-between gap-3 border-b border-[#F0ECE6]">
          <h2 className="font-display text-[15px] font-bold text-[#1C1917]">
            {t.tableTitle}
          </h2>
          {summary.rangeCustomers.length > 0 && (
            <span className="text-[12px] font-medium" style={{ color: MUTED }}>
              {t.tableCount(summary.cameBackCount)}
            </span>
          )}
        </div>

        {summary.rangeCustomers.length === 0 ? (
          <p className="px-5 py-5 text-[13px]" style={{ color: MUTED }}>
            {t.emptyTable}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] border-collapse">
              <thead>
                <tr style={{ backgroundColor: "#FAF8F6" }}>
                  <th
                    className="px-5 py-2.5 text-start text-[11px] font-semibold uppercase tracking-[0.06em]"
                    style={{ color: MUTED }}
                  >
                    {t.colCustomer}
                  </th>
                  <th
                    className="px-3 py-2.5 text-start text-[11px] font-semibold uppercase tracking-[0.06em]"
                    style={{ color: MUTED }}
                  >
                    {t.colCard}
                  </th>
                  <th
                    className="px-3 py-2.5 text-end text-[11px] font-semibold uppercase tracking-[0.06em]"
                    style={{ color: MUTED }}
                  >
                    {t.colBalance}
                  </th>
                  <th
                    className="px-3 py-2.5 text-end text-[11px] font-semibold uppercase tracking-[0.06em]"
                    style={{ color: MUTED }}
                  >
                    {t.colVisits}
                  </th>
                  <th
                    className="px-5 py-2.5 text-end text-[11px] font-semibold uppercase tracking-[0.06em]"
                    style={{ color: MUTED }}
                  >
                    {t.colStatus}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F1ED]">
                {summary.rangeCustomers.slice(0, 40).map((customer) => (
                  <tr
                    key={customer.id}
                    className="hover:bg-[#FBF8F4]/70 transition-colors"
                  >
                    <td className="px-5 py-3 font-medium text-[#1C1917] whitespace-nowrap">
                      <Link
                        href={`/app/members/${customer.id}`}
                        className="hover:text-[#A8532A] hover:underline inline-flex items-center min-h-[28px]"
                      >
                        {customer.name}
                      </Link>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          customer.program === "points"
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "bg-stone-100 text-[#57534E] border border-stone-200"
                        }`}
                      >
                        {customer.program === "points" ? t.pillPoints : t.pillStamp}
                      </span>
                    </td>
                    <td
                      className="px-3 py-3 text-end tabular-nums text-[#1C1917] whitespace-nowrap"
                      dir="ltr"
                    >
                      {customer.balance} / {customer.target}
                    </td>
                    <td className="px-3 py-3 text-end tabular-nums font-semibold text-[#1C1917]">
                      {customer.visits}
                    </td>
                    <td className="px-5 py-3 text-end whitespace-nowrap">
                      <span
                        className={`text-[11.5px] font-semibold ${
                          customer.cameBack ? "text-[#1F7A4D]" : "text-[#57534E]"
                        }`}
                      >
                        {customer.cameBack ? t.statusReturning : t.statusFirst}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      </>)}

      {viewTab === "team" && (<>
      {/* Staff activity & Anti-fraud watch */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white rounded-[18px] border border-[#EAE4DC] p-5 space-y-3">
          <div className="space-y-0.5">
            <h2 className="text-[15px] font-bold text-[#1C1917]">
              {lang === "ar" ? "نشاط الموظفين" : "Staff activity"}
            </h2>
            <p className="text-[12px]" style={{ color: MUTED }}>
              {lang === "ar"
                ? "عدد الأختام/النقاط والمكافآت لكل كاشير في الفترة المختارة."
                : "Actions recorded per cashier PIN during this period."}
            </p>
          </div>
          {summary.staffBreakdown.length === 0 ? (
            <p className="text-[13px]" style={{ color: MUTED }}>
              {lang === "ar"
                ? "مفيش نشاط موظفين في الفترة دي."
                : "No staff actions in this period yet."}
            </p>
          ) : (
            <div className="divide-y divide-[#F4F1ED]">
              {summary.staffBreakdown.map((row) => (
                <div
                  key={row.label}
                  className="py-2.5 flex items-center justify-between gap-3 text-[13.5px]"
                >
                  <span className="font-semibold text-[#1C1917] truncate">
                    {row.label === "staff"
                      ? lang === "ar"
                        ? "كود المحل المشترك"
                        : "Shared shop PIN"
                      : row.label === "owner"
                        ? lang === "ar"
                          ? "صاحب المحل"
                          : "Owner"
                        : row.label === "referral"
                          ? lang === "ar"
                            ? "دعوة صديق (واتساب)"
                            : "WhatsApp referral"
                          : row.label === "birthday"
                            ? lang === "ar"
                              ? "هدية عيد ميلاد 🎂"
                              : "Birthday bonus 🎂"
                            : row.label}
                  </span>
                  <div className="flex items-center gap-3 tabular-nums shrink-0 text-[12.5px]">
                    <span className="text-[#57534E]">
                      {row.stamps} {lang === "ar" ? "إضافة" : "earns"}
                    </span>
                    <span className="text-[#57534E]">
                      {row.redeems} {lang === "ar" ? "مكافأة" : "redeems"}
                    </span>
                    <span className="font-bold text-[#1C1917]">
                      {row.total}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-[18px] border border-[#EAE4DC] p-5 space-y-3">
          <div className="space-y-0.5">
            <h2 className="text-[15px] font-bold text-[#1C1917]">
              {lang === "ar" ? "تنبيهات التلاعب" : "Fraud & abuse watch"}
            </h2>
            <p className="text-[12px]" style={{ color: MUTED }}>
              {lang === "ar"
                ? "رصد أي أختام متكررة بسرعة (٣+ في ساعة) أو استلام مكافآت غير معتاد."
                : "Flags rapid repeats (3+ stamps in 60 min or 2+ redeems in 24h)."}
            </p>
          </div>
          {summary.fraudAlerts.length === 0 ? (
            <div className="rounded-[12px] bg-[#1F7A4D]/8 border border-[#1F7A4D]/25 px-3.5 py-3 text-[13px] font-semibold text-[#1F7A4D]">
              {lang === "ar"
                ? "الوضع تمام — مفيش أي نشاط غير طبيعي في الفترة دي."
                : "All clear — no unusual stamping patterns detected."}
            </div>
          ) : (
            <div className="space-y-2">
              {summary.fraudAlerts.map((alert) => (
                <div
                  key={`${alert.kind}-${alert.memberId}`}
                  className="rounded-[12px] bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex items-center justify-between gap-3 text-[13px]"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/app/members/${alert.memberId}`}
                      className="font-semibold text-[#1C1917] hover:underline truncate block"
                    >
                      {alert.memberName}
                    </Link>
                    <p className="text-[12px] text-amber-900">
                      {alert.kind === "rapid_stamps"
                        ? lang === "ar"
                          ? `${alert.count} إضافات في أقل من ساعة`
                          : `${alert.count} stamps within ${alert.windowLabel}`
                        : lang === "ar"
                          ? `${alert.count} استلام مكافأة خلال ٢٤ ساعة`
                          : `${alert.count} redeems within ${alert.windowLabel}`}
                      {alert.staffLabel ? ` · ${alert.staffLabel}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-200/70 text-amber-950 text-[11px] font-bold tabular-nums">
                    {alert.count}×
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {summary.branchBreakdown.length > 0 && (
        <section className="bg-white rounded-[18px] border border-[#EAE4DC] p-5 space-y-3">
          <div className="space-y-0.5">
            <h2 className="text-[15px] font-bold text-[#1C1917]">
              {lang === "ar" ? "النشاط حسب الفرع" : "Activity by branch"}
            </h2>
            <p className="text-[12px]" style={{ color: MUTED }}>
              {lang === "ar"
                ? "إجمالي الأختام والمكافآت المتسجلة من كل فرع في الفترة دي."
                : "Total earns and redeems logged by each branch in this period."}
            </p>
          </div>
          <div className="divide-y divide-[#F4F1ED]">
            {summary.branchBreakdown.map((row) => (
              <div
                key={row.label}
                className="py-2.5 flex items-center justify-between gap-3 text-[13.5px]"
              >
                <span className="font-semibold text-[#1C1917] truncate">
                  {row.label}
                </span>
                <div className="flex items-center gap-3 tabular-nums shrink-0 text-[12.5px]">
                  <span className="text-[#57534E]">
                    {row.stamps} {lang === "ar" ? "إضافة" : "earns"}
                  </span>
                  <span className="text-[#57534E]">
                    {row.redeems} {lang === "ar" ? "مكافأة" : "redeems"}
                  </span>
                  <span className="font-bold text-[#1C1917]">{row.total}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      </>)}

      {viewTab === "customers" && (<>
      {/* Smart Review Shield Private Feedback Inbox */}
      <section className="bg-white rounded-[18px] border border-[#EAE4DC] p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5">
            <h2 className="text-[15px] font-bold text-[#1C1917]">
              {lang === "ar"
                ? "تقييمات وشكاوى خاصة (Review Shield 🛡️)"
                : "Private feedback inbox (Review Shield 🛡️)"}
            </h2>
            <p className="text-[12px]" style={{ color: MUTED }}>
              {lang === "ar"
                ? "التقييمات من 1 إلى 3 نجوم بتتحجز هنا في سريّة ليك بس بدل ما تنزل على Google Maps."
                : "1–3★ ratings stay privately here so you can resolve issues instead of hurting your Google rating."}
            </p>
          </div>
          {unresolvedFeedbackCount > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[11.5px] font-bold tabular-nums">
              {lang === "ar"
                ? `${unresolvedFeedbackCount} قيد المتابعة`
                : `${unresolvedFeedbackCount} open`}
            </span>
          )}
        </div>
        {feedbackItems.length === 0 ? (
          <div className="rounded-[12px] bg-[#1F7A4D]/8 border border-[#1F7A4D]/25 px-3.5 py-3 text-[13px] font-semibold text-[#1F7A4D]">
            {lang === "ar"
              ? "مفيش أي شكاوى خاصة حاليًا — شغلك ممتاز! ⭐"
              : "No private complaints yet — great work! ⭐"}
          </div>
        ) : (
          <div className="space-y-2.5">
            {feedbackItems.slice(0, 20).map((item) => {
              const waDigits = cleanWhatsappDigits(item.memberPhone || "");
              const waUrl = waDigits
                ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
                    lang === "ar"
                      ? `أهلاً يا ${item.memberName}، أنا صاحب ${shopBase.name}. وصلتنا ملاحظتك وبنعتذر جدًا عن أي تقصير — حابين نعوضك في زيارتك الجاية ❤️`
                      : `Hi ${item.memberName}, this is the owner of ${shopBase.name}. We received your feedback and apologize — we'd love to make it right on your next visit ❤️`
                  )}`
                : "";
              return (
                <div
                  key={item.id}
                  className={`rounded-[14px] border p-3.5 space-y-2 ${
                    item.resolved
                      ? "bg-[#FAF8F6] border-[#EAE4DC] opacity-75"
                      : "bg-amber-50/70 border-amber-200"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="px-2 py-0.5 rounded-full bg-white border border-amber-200 text-[12px] font-bold text-amber-800 shrink-0"
                        dir="ltr"
                      >
                        {"★".repeat(item.rating)}{"☆".repeat(3 - Math.min(3, item.rating))} {item.rating}/5
                      </span>
                      <span className="text-[13.5px] font-bold text-[#1C1917] truncate">
                        {item.memberName}
                      </span>
                    </div>
                    <span className="text-[11.5px] text-[#57534E] tabular-nums">
                      {ago(item.createdAt, lang)}
                    </span>
                  </div>
                  {item.comment && (
                    <p className="text-[13px] text-[#1C1917] leading-relaxed" dir="auto">
                      {item.comment}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center min-h-[38px] px-3 rounded-[10px] bg-[#1F7A4D] hover:bg-[#19653F] text-white text-[12px] font-semibold"
                      >
                        {lang === "ar" ? "تواصل واتساب" : "WhatsApp"}
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={fbBusyId === item.id}
                      onClick={() => void toggleFeedbackResolved(item)}
                      className="inline-flex items-center min-h-[38px] px-3 rounded-[10px] bg-white border border-[#EAE4DC] text-[12px] font-semibold text-[#1C1917] cursor-pointer disabled:opacity-60"
                    >
                      {item.resolved
                        ? lang === "ar"
                          ? "تم الحل ✓"
                          : "Resolved ✓"
                        : lang === "ar"
                          ? "تحديد كـ تم الحل"
                          : "Mark resolved"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      </>)}

      <p className="text-[11.5px] leading-relaxed" style={{ color: MUTED }}>
        {t.footnote}
        {summary.capped ? ` ${t.capped}` : ""}
      </p>
    </div>
  );
}
