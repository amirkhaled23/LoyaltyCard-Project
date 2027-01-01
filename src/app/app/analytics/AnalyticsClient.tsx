"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n";
import { BidiText } from "@/components/BidiText";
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
    tabOverview: "Overview",
    tabTeam: "Team & branches",
    tabReviews: "Reviews & feedback",
    today: "Today",
    last7: "7D",
    last30: "30D",
    all: "All",
    custom: "Custom",
    from: "From",
    to: "To",
    cardLabel: "Card",
    allCards: "All cards",
    stampCard: "Stamp card",
    pointsCard: "Points card",
    kpiVisits: "Visits",
    kpiVisitsSub: (ret: number, todayN: number) =>
      `${ret} returning · ${todayN} today`,
    kpiRevenue: "Repeat sales (est.)",
    kpiRevenueSub: (avg: number) => `Avg ticket: ${avg.toLocaleString("en-US")} EGP`,
    edit: "Edit",
    save: "Save",
    cancel: "Cancel",
    saved: "Saved ✓",
    saveError: "Could not save",
    netError: "Network error",
    kpiNew: "New customers",
    kpiNewSub: (total: number) => `${total.toLocaleString("en-US")} total`,
    kpiRewards: "Rewards redeemed",
    kpiRewardsSub: (ready: number) => `${ready} ready to claim`,
    actionNearTitle: "One step to reward",
    actionNearCta: "Send reminder",
    actionAwayTitle: "Away 21+ days",
    actionAwayCta: "Win them back",
    actionFeedbackTitle: "Open private feedback",
    actionFeedbackCta: "Open reviews",
    actionReadyTitle: "Ready to redeem",
    actionReadyCta: "Open staff screen",
    chartTitle: "Performance over time",
    chartSub: (from: string, to: string, total: number, avg: number) =>
      `${from} – ${to} · ${total.toLocaleString("en-US")} total (${avg}/period)`,
    metricVisits: "Visits",
    metricNew: "New",
    metricStamps: "Stamps",
    metricPoints: "Points",
    metricIssued: "Issued",
    metricRewards: "Rewards",
    customersLabel: (n: number) => `${n} ${n === 1 ? "customer" : "customers"}`,
    chartEmpty: "No activity recorded in this period yet.",
    openStaff: "Open staff screen",
    weekdayTitle: "Busiest days of the week",
    weekdaySub: "Distinct visits by Cairo weekday.",
    peakDay: (day: string) => `Peak: ${day}`,
    returningShare: (pct: number) => `${pct}% returning visits`,
    returningDetail: (ret: number, first: number) =>
      `${ret} returning · ${first} first-time`,
    activityTitle: "Recent activity",
    allMembers: "All members",
    noActivity: "Nothing yet in this period.",
    earnedStamp: "earned +1 stamp",
    redeemed: "redeemed a reward",
    staffTitle: "Staff activity",
    staffSub: "Earns and redeems logged by each cashier PIN.",
    staffEmpty: "No staff actions in this period yet.",
    earns: "earns",
    redeems: "redeems",
    fraudTitle: "Fraud & abuse watch",
    fraudSub: "Flags rapid repeats (3+ stamps in 60 min or 2+ redeems in 24h).",
    fraudClear: "All clear — no unusual stamping patterns detected.",
    branchTitle: "Activity by branch",
    branchSub: "Total earns and redeems logged per branch.",
    reviewsTitle: "Private feedback inbox (Review Shield)",
    reviewsSub:
      "1–3★ ratings stay privately here so you can resolve issues instead of hurting your Google rating.",
    filterAll: "All",
    filterOpen: "Open",
    filterResolved: "Resolved",
    reviewsEmpty: "No private complaints yet — great work!",
    reviewsEmptyFiltered: "No feedback matches this filter.",
    whatsapp: "WhatsApp",
    markResolved: "Mark resolved",
    resolved: "Resolved ✓",
    footnote:
      "Each customer counts as one visit per calendar day (Africa/Cairo).",
    capped:
      "Your history is long, so the oldest events were not included on this screen.",
    daysShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  },
  ar: {
    pageTitle: "التحليلات — سيل",
    tabOverview: "الملخص",
    tabTeam: "الموظفين والفروع",
    tabReviews: "التقييمات والشكاوى",
    today: "اليوم",
    last7: "7 أيام",
    last30: "30 يوم",
    all: "الكل",
    custom: "مخصص",
    from: "من",
    to: "إلى",
    cardLabel: "الكارت",
    allCards: "كل الكروت",
    stampCard: "الأختام",
    pointsCard: "النقاط",
    kpiVisits: "الزيارات",
    kpiVisitsSub: (ret: number, todayN: number) =>
      `منها ${ret} راجعة · اليوم ${todayN}`,
    kpiRevenue: "المبيعات الراجعة التقديرية",
    kpiRevenueSub: (avg: number) =>
      `متوسط الفاتورة: ${avg.toLocaleString("en-US")} ج.م`,
    edit: "تعديل",
    save: "حفظ",
    cancel: "إلغاء",
    saved: "اتحفظ ✓",
    saveError: "تعذر الحفظ",
    netError: "خطأ اتصال",
    kpiNew: "عملاء جدد",
    kpiNewSub: (total: number) =>
      `إجمالي العملاء: ${total.toLocaleString("en-US")}`,
    kpiRewards: "مكافآت اتصرفت",
    kpiRewardsSub: (ready: number) => `${ready} جاهز للاستلام دلوقتي`,
    actionNearTitle: "قريبين من المكافأة",
    actionNearCta: "ابعت تذكير",
    actionAwayTitle: "غابوا أكتر من 21 يوم",
    actionAwayCta: "رجّعهم للمحل",
    actionFeedbackTitle: "شكاوى خاصة مفتوحة",
    actionFeedbackCta: "افتح الشكاوى",
    actionReadyTitle: "جاهزين للمكافأة",
    actionReadyCta: "افتح شاشة الكاشير",
    chartTitle: "الأداء خلال الفترة",
    chartSub: (from: string, to: string, total: number, avg: number) =>
      `${from} – ${to} · الإجمالي ${total.toLocaleString("en-US")} (متوسط ${avg})`,
    metricVisits: "الزيارات",
    metricNew: "عملاء جدد",
    metricStamps: "الأختام",
    metricPoints: "النقاط",
    metricIssued: "الإضافات",
    metricRewards: "المكافآت",
    customersLabel: (n: number) => (n === 1 ? "عميل واحد" : `${n} عملاء`),
    chartEmpty: "لسه مفيش نشاط مسجّل في الفترة دي.",
    openStaff: "افتح شاشة الكاشير",
    weekdayTitle: "أكتر أيام الأسبوع زحمة",
    weekdaySub: "عدد الزيارات الفريدة حسب اليوم بتوقيت القاهرة.",
    peakDay: (day: string) => `أكتر يوم: ${day}`,
    returningShare: (pct: number) => `${pct}% زيارات راجعة`,
    returningDetail: (ret: number, first: number) =>
      `${ret} راجعة · ${first} أول مرة`,
    activityTitle: "آخر الحركات في المحل",
    allMembers: "كل العملاء",
    noActivity: "لسه مفيش حركات في الفترة دي.",
    earnedStamp: "خد +1 ختم",
    redeemed: "استلم مكافأة",
    staffTitle: "نشاط الموظفين",
    staffSub: "عدد الإضافات والمكافآت المسجّلة لكل كود كاشير.",
    staffEmpty: "مفيش نشاط موظفين في الفترة دي.",
    earns: "إضافة",
    redeems: "مكافأة",
    fraudTitle: "تنبيهات التلاعب",
    fraudSub: "رصد الأختام المتكررة بسرعة (٣+ في ساعة) أو استلام مكافآت غير معتاد.",
    fraudClear: "الوضع تمام — مفيش أي نشاط غير طبيعي في الفترة دي.",
    branchTitle: "النشاط حسب الفرع",
    branchSub: "إجمالي الأختام والمكافآت المسجّلة من كل فرع.",
    reviewsTitle: "التقييمات والشكاوى الخاصة (Review Shield)",
    reviewsSub:
      "التقييمات من 1 إلى 3 نجوم بتوصل ليك هنا في سرية بدل ما تنزل على Google Maps.",
    filterAll: "الكل",
    filterOpen: "مفتوحة",
    filterResolved: "تم حلها",
    reviewsEmpty: "مفيش أي شكاوى خاصة حاليًا — شغلك ممتاز!",
    reviewsEmptyFiltered: "مفيش تقييمات مطابقة للفلتر ده.",
    whatsapp: "تواصل واتساب",
    markResolved: "تحديد كـ تم الحل",
    resolved: "تم الحل ✓",
    footnote:
      "كل عميل بيتحسب زيارة واحدة في اليوم الواحد بتوقيت القاهرة.",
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
      className={`inline-flex items-center px-1.5 py-0.5 rounded-full border text-[11px] font-semibold tabular-nums shrink-0 ${tone}`}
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
  const [viewTab, setViewTab] = useState<"overview" | "team" | "reviews">("overview");
  const [metric, setMetric] = useState<AnalyticsMetric>(initialMetric);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const presets = useMemo(
    () => [
      { key: "today", label: t.today, from: today, to: today },
      { key: "7d", label: t.last7, from: shiftKey(today, -6), to: today },
      { key: "30d", label: t.last30, from: shiftKey(today, -29), to: today },
      { key: "all", label: t.all, from: joinKey, to: today },
    ],
    [joinKey, t.all, t.last30, t.last7, t.today, today]
  );

  const activePreset = presets.find(
    (p) => p.from === summary.from && p.to === summary.to
  );
  const [showCustomDates, setShowCustomDates] = useState(!activePreset);

  // Avg ticket inline editor inside Repeat Sales KPI card
  const [editingAvgCheck, setEditingAvgCheck] = useState(false);
  const [avgCheckInput, setAvgCheckInput] = useState(String(initialAvgCheckEgp));
  const [savedAvgCheck, setSavedAvgCheck] = useState(initialAvgCheckEgp);
  const [roiSaving, setRoiSaving] = useState(false);
  const [roiMsg, setRoiMsg] = useState<{ text: string; ok: boolean } | null>(null);

  // Private feedback inbox
  const [feedbackItems, setFeedbackItems] = useState<PrivateFeedbackItem[]>(initialFeedback);
  const [feedbackFilter, setFeedbackFilter] = useState<"all" | "open" | "resolved">("all");
  const [fbBusyId, setFbBusyId] = useState<string | null>(null);

  const avgCheckEgp = Math.max(
    10,
    Math.min(50000, Math.round(Number(avgCheckInput) || savedAvgCheck || 150))
  );
  const returningRevenueEgp = summary.returningVisits * savedAvgCheck;
  const unresolvedFeedbackCount = feedbackItems.filter((i) => !i.resolved).length;
  const filteredFeedback = useMemo(() => {
    if (feedbackFilter === "open") return feedbackItems.filter((i) => !i.resolved);
    if (feedbackFilter === "resolved") return feedbackItems.filter((i) => i.resolved);
    return feedbackItems;
  }, [feedbackFilter, feedbackItems]);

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
        setRoiMsg({ text: t.saveError, ok: false });
        return;
      }
      setSavedAvgCheck(cleanVal);
      setEditingAvgCheck(false);
      setRoiMsg({ text: t.saved, ok: true });
      setTimeout(() => setRoiMsg(null), 2200);
    } catch {
      setRoiMsg({ text: t.netError, ok: false });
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

  function navigate(
    nextFrom: string,
    nextTo: string,
    nextCard: CardFilter = summary.activeCardFilter
  ) {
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

  const earnedLabel =
    summary.activeCardFilter === "points"
      ? t.metricPoints
      : summary.activeCardFilter === "stamps"
      ? t.metricStamps
      : summary.cardCounts.points > 0 && summary.cardCounts.stamps > 0
      ? t.metricIssued
      : summary.program === "points"
      ? t.metricPoints
      : t.metricStamps;

  const metricTabs: { key: AnalyticsMetric; label: string }[] = [
    { key: "visits", label: t.metricVisits },
    { key: "newMembers", label: t.metricNew },
    { key: "earned", label: earnedLabel },
    { key: "rewards", label: t.metricRewards },
  ];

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
  const activeMetricLabel =
    metricTabs.find((m) => m.key === metric)?.label || t.metricVisits;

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

  // Weekday chart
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

  const totalSplitVisits = summary.returningVisits + summary.firstTimeVisits;
  const returningPct =
    totalSplitVisits > 0
      ? Math.round((summary.returningVisits / totalSplitVisits) * 100)
      : 0;

  const maxStaffTotal = summary.staffBreakdown.reduce(
    (m, row) => Math.max(m, row.total),
    1
  );
  const maxBranchTotal = summary.branchBreakdown.reduce(
    (m, row) => Math.max(m, row.total),
    1
  );

  return (
    <div className="space-y-5 pb-10">
      {/* Single Calm Top Control Bar */}
      <div className="space-y-2.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* 3-tab segmented switcher */}
          <div
            role="tablist"
            aria-label={lang === "ar" ? "أقسام التحليلات" : "Analytics views"}
            className="inline-flex flex-wrap gap-1 p-1 rounded-[14px] bg-[#EFEAE2] border border-[#E5DDD2] self-start"
          >
            {(
              [
                { key: "overview" as const, label: t.tabOverview },
                {
                  key: "team" as const,
                  label: t.tabTeam,
                  badge:
                    summary.fraudAlerts.length > 0
                      ? summary.fraudAlerts.length
                      : undefined,
                },
                {
                  key: "reviews" as const,
                  label: t.tabReviews,
                  badge:
                    unresolvedFeedbackCount > 0
                      ? unresolvedFeedbackCount
                      : undefined,
                },
              ] as const
            ).map((item) => {
              const active = viewTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setViewTab(item.key)}
                  className={`min-h-[38px] px-3.5 rounded-[10px] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-white text-[#1C1917] shadow-sm"
                      : "text-[#57534E] hover:text-[#1C1917]"
                  }`}
                >
                  <span>{item.label}</span>
                  {"badge" in item && item.badge !== undefined && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10.5px] font-bold tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Date range pills (hidden on Reviews tab since feedback is unfiltered) */}
          {viewTab !== "reviews" && (
            <div className="flex flex-wrap items-center gap-1.5">
              {presets.map((preset) => {
                const active = activePreset?.key === preset.key && !showCustomDates;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    disabled={busy}
                    aria-pressed={active}
                    onClick={() => {
                      setShowCustomDates(false);
                      navigate(preset.from, preset.to);
                    }}
                    className={`min-h-[38px] px-3 rounded-[10px] text-[12.5px] font-semibold border transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                      active
                        ? "bg-[#1C1917] text-white border-[#1C1917]"
                        : "bg-white text-[#57534E] border-[#E5DDD2] hover:text-[#1C1917]"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
              <button
                type="button"
                aria-expanded={showCustomDates}
                onClick={() => setShowCustomDates((v) => !v)}
                className={`min-h-[38px] px-3 rounded-[10px] text-[12.5px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  showCustomDates || !activePreset
                    ? "bg-[#FDF7F2] text-[#A8532A] border-[#E7C9B4]"
                    : "bg-white text-[#57534E] border-[#E5DDD2] hover:text-[#1C1917]"
                }`}
              >
                {t.custom}
              </button>
            </div>
          )}
        </div>

        {/* Collapsible custom date inputs + optional dual-card filter */}
        {viewTab !== "reviews" &&
          (showCustomDates ||
            (summary.cardCounts.stamps > 0 && summary.cardCounts.points > 0)) && (
            <div className="flex flex-wrap items-end justify-between gap-3 rounded-[14px] bg-white border border-[#E9E5DF] px-4 py-3">
              {showCustomDates && (
                <div className="flex flex-wrap items-end gap-2.5">
                  <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#57534E]">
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
                      className="h-[38px] px-2.5 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[12.5px] font-medium text-[#1C1917] tabular-nums"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[11px] font-semibold text-[#57534E]">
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
                      className="h-[38px] px-2.5 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[12.5px] font-medium text-[#1C1917] tabular-nums"
                    />
                  </label>
                </div>
              )}

              {summary.cardCounts.stamps > 0 && summary.cardCounts.points > 0 && (
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label={t.cardLabel}
                >
                  <span className="text-[11px] font-semibold text-[#57534E] me-1">
                    {t.cardLabel}:
                  </span>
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
                        className={`h-[34px] px-3 rounded-[9px] text-[12px] font-semibold border transition-colors cursor-pointer disabled:opacity-60 ${
                          active
                            ? "bg-[#1C1917] text-white border-[#1C1917]"
                            : "bg-[#FBF8F4] text-[#57534E] border-[#EAE4DC] hover:text-[#1C1917]"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
      </div>

      {/* ============================ OVERVIEW TAB ============================ */}
      {viewTab === "overview" && (
        <>
          {/* 1. Four Calm, Crystal-Clear KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Visits */}
            <div className="bg-white rounded-[16px] border border-[#E9E5DF] p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#57534E]">
                  {t.kpiVisits}
                </span>
                <Delta value={percent(summary.visits, summary.previous.visits)} />
              </div>
              <div>
                <p className="text-[30px] leading-none font-bold tabular-nums text-[#1C1917]">
                  {summary.visits.toLocaleString("en-US")}
                </p>
                <p className="mt-1.5 text-[12px] text-[#57534E]">
                  {t.kpiVisitsSub(summary.returningVisits, summary.todayVisits)}
                </p>
              </div>
            </div>

            {/* Estimated Repeat Sales (calm warm card with inline edit) */}
            <div className="bg-[#FDF7F2] rounded-[16px] border border-[#E7D4C5] p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#8B411F]">
                  {t.kpiRevenue}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingAvgCheck((v) => !v);
                    setRoiMsg(null);
                  }}
                  className="text-[11.5px] font-semibold text-[#A8532A] hover:underline underline-offset-2 cursor-pointer shrink-0"
                >
                  {editingAvgCheck ? t.cancel : t.edit}
                </button>
              </div>
              <div>
                <p className="text-[26px] sm:text-[28px] leading-none font-bold tabular-nums text-[#1C1917]">
                  {returningRevenueEgp.toLocaleString("en-US")}{" "}
                  <span className="text-[14px] font-semibold text-[#8B411F]">
                    {lang === "ar" ? "ج.م" : "EGP"}
                  </span>
                </p>
                {editingAvgCheck ? (
                  <div className="mt-2 flex items-center gap-1.5">
                    <input
                      type="number"
                      min={10}
                      max={50000}
                      dir="ltr"
                      aria-label={
                        lang === "ar"
                          ? "متوسط سعر الفاتورة بالجنيه"
                          : "Average ticket in EGP"
                      }
                      value={avgCheckInput}
                      onChange={(e) => setAvgCheckInput(e.target.value)}
                      className="w-20 h-[34px] px-2 rounded-[8px] border border-[#E0C8B5] bg-white text-[13px] font-bold text-[#1C1917] tabular-nums"
                    />
                    <button
                      type="button"
                      disabled={roiSaving}
                      onClick={() => void saveAvgCheck()}
                      className="h-[34px] px-3 rounded-[8px] bg-[#A8532A] hover:bg-[#934621] text-white text-[12px] font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {roiSaving ? "…" : t.save}
                    </button>
                  </div>
                ) : (
                  <p className="mt-1.5 text-[12px] text-[#78533E]">
                    {t.kpiRevenueSub(savedAvgCheck)}
                  </p>
                )}
                {roiMsg && (
                  <p
                    className={`mt-1 text-[11.5px] font-semibold ${
                      roiMsg.ok ? "text-[#1F7A4D]" : "text-[#B4342A]"
                    }`}
                  >
                    {roiMsg.text}
                  </p>
                )}
              </div>
            </div>

            {/* New customers */}
            <div className="bg-white rounded-[16px] border border-[#E9E5DF] p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#57534E]">
                  {t.kpiNew}
                </span>
                <Delta
                  value={percent(summary.newMembers, summary.previous.newMembers)}
                />
              </div>
              <div>
                <p className="text-[30px] leading-none font-bold tabular-nums text-[#1C1917]">
                  {summary.newMembers.toLocaleString("en-US")}
                </p>
                <p className="mt-1.5 text-[12px] text-[#57534E]">
                  {t.kpiNewSub(summary.totalMembers)}
                </p>
              </div>
            </div>

            {/* Rewards redeemed */}
            <div className="bg-white rounded-[16px] border border-[#E9E5DF] p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#57534E]">
                  {t.kpiRewards}
                </span>
                <Delta
                  value={percent(summary.rewardsTaken, summary.previous.rewards)}
                />
              </div>
              <div>
                <p className="text-[30px] leading-none font-bold tabular-nums text-[#1C1917]">
                  {summary.rewardsTaken.toLocaleString("en-US")}
                </p>
                <p className="mt-1.5 text-[12px] text-[#57534E]">
                  {t.kpiRewardsSub(summary.progressBuckets.ready)}
                </p>
              </div>
            </div>
          </div>

          {/* 2. Quick Actions Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-[16px] border border-[#E9E5DF] px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-[#57534E]">
                  {t.actionNearTitle}
                </p>
                <p className="text-[22px] font-bold tabular-nums text-[#1C1917] leading-tight mt-0.5">
                  {summary.oneAway}
                </p>
              </div>
              <Link
                href="/app/messages"
                className="shrink-0 min-h-[38px] px-3.5 rounded-[10px] border border-[#E7C9B4] bg-[#FDF7F2] hover:bg-[#A8532A] text-[#A8532A] hover:text-white text-[12.5px] font-semibold inline-flex items-center transition-colors whitespace-nowrap"
              >
                {t.actionNearCta}
              </Link>
            </div>

            <div className="bg-white rounded-[16px] border border-[#E9E5DF] px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-[#57534E]">
                  {t.actionAwayTitle}
                </p>
                <p className="text-[22px] font-bold tabular-nums text-[#1C1917] leading-tight mt-0.5">
                  {summary.lapsed}
                </p>
              </div>
              <Link
                href="/app/messages"
                className="shrink-0 min-h-[38px] px-3.5 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] hover:border-[#A8532A]/40 text-[#1C1917] text-[12.5px] font-semibold inline-flex items-center transition-colors whitespace-nowrap"
              >
                {t.actionAwayCta}
              </Link>
            </div>

            {unresolvedFeedbackCount > 0 ? (
              <div className="bg-amber-50 rounded-[16px] border border-amber-200 px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-amber-900">
                    {t.actionFeedbackTitle}
                  </p>
                  <p className="text-[22px] font-bold tabular-nums text-amber-950 leading-tight mt-0.5">
                    {unresolvedFeedbackCount}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewTab("reviews")}
                  className="shrink-0 min-h-[38px] px-3.5 rounded-[10px] bg-amber-900 hover:bg-amber-950 text-white text-[12.5px] font-semibold inline-flex items-center cursor-pointer transition-colors whitespace-nowrap"
                >
                  {t.actionFeedbackCta}
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-[16px] border border-[#E9E5DF] px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-[#57534E]">
                    {t.actionReadyTitle}
                  </p>
                  <p className="text-[22px] font-bold tabular-nums text-[#1C1917] leading-tight mt-0.5">
                    {summary.progressBuckets.ready}
                  </p>
                </div>
                <Link
                  href="/app/staff"
                  className="shrink-0 min-h-[38px] px-3.5 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] hover:border-[#A8532A]/40 text-[#1C1917] text-[12.5px] font-semibold inline-flex items-center transition-colors whitespace-nowrap"
                >
                  {t.actionReadyCta}
                </Link>
              </div>
            )}
          </div>

          {/* 3. Trend Chart with EXPLICIT Metric Tabs */}
          <section
            className="bg-white rounded-[18px] border p-5 space-y-4"
            style={{ borderColor: HAIRLINE }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
                  {t.chartTitle}
                </h2>
                <p className="text-[12px] mt-0.5" style={{ color: MUTED }}>
                  {t.chartSub(
                    dateLabel(summary.from, lang),
                    dateLabel(summary.to, lang),
                    seriesTotal,
                    seriesAvg
                  )}
                </p>
              </div>

              <div
                role="group"
                aria-label={t.chartTitle}
                className="inline-flex flex-wrap gap-1 p-1 rounded-[12px] bg-[#F4EFE8] border border-[#EAE4DC] self-start"
              >
                {metricTabs.map((item) => {
                  const active = metric === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => selectMetric(item.key)}
                      className={`h-[34px] px-3 rounded-[9px] text-[12.5px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? "bg-white text-[#A8532A] shadow-sm"
                          : "text-[#57534E] hover:text-[#1C1917]"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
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
                  {activePointValue.toLocaleString("en-US")} {activeMetricLabel}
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
                  className="min-h-[42px] px-4 rounded-[11px] bg-[#A8532A] hover:bg-[#934621] text-white text-[13px] font-semibold inline-flex items-center transition-colors"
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
                  aria-label={`${activeMetricLabel} chart`}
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
                            {dateLabel(point.label, lang)}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </section>

          {/* 4. Focused Bottom 2-Column Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Busiest days + returning share */}
            <section
              className="bg-white rounded-[18px] border p-5 flex flex-col justify-between gap-5"
              style={{ borderColor: HAIRLINE }}
            >
              <div className="space-y-4">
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

                <div className="grid grid-cols-7 gap-2 items-end h-[132px] pt-2">
                  {summary.weekdayVisits.map((item) => {
                    const pct =
                      weekdayMax > 0
                        ? Math.round((item.visits / weekdayMax) * 100)
                        : 0;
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
              </div>

              <div className="pt-4 border-t border-[#F0ECE6] space-y-2">
                <div className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="font-semibold text-[#1C1917]">
                    {t.returningShare(returningPct)}
                  </span>
                  <span className="tabular-nums text-[12px]" style={{ color: MUTED }}>
                    {t.returningDetail(
                      summary.returningVisits,
                      summary.firstTimeVisits
                    )}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#ECE7E0] overflow-hidden flex">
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
                          backgroundColor: "#D6CEC3",
                        }}
                      />
                    </>
                  )}
                </div>
              </div>
            </section>

            {/* Recent activity */}
            <section
              className="bg-white rounded-[18px] border overflow-hidden flex flex-col"
              style={{ borderColor: HAIRLINE }}
            >
              <div className="px-5 py-4 border-b border-[#F0ECE6] flex items-center justify-between gap-3">
                <h2 className="font-display text-[16px] font-bold text-[#1C1917]">
                  {t.activityTitle}
                </h2>
                <Link
                  href="/app/members"
                  className="text-[12.5px] font-semibold text-[#A8532A] hover:underline underline-offset-4 whitespace-nowrap"
                >
                  {lang === "ar" ? `${t.allMembers} ←` : `${t.allMembers} →`}
                </Link>
              </div>
              {summary.activity.length === 0 ? (
                <div className="px-5 py-8 text-[13px] text-center" style={{ color: MUTED }}>
                  {t.noActivity}
                </div>
              ) : (
                <ul className="divide-y divide-[#F4F1ED]">
                  {summary.activity.slice(0, 6).map((item) => (
                    <li key={item.key}>
                      <Link
                        href={`/app/members/${item.memberId}`}
                        className="flex items-center gap-3 px-5 py-3 min-h-[52px] hover:bg-[#FBF8F4]/80 transition-colors"
                      >
                        <span
                          className="shrink-0 inline-flex items-center justify-center rounded-full text-[11px] font-bold"
                          style={{
                            width: 30,
                            height: 30,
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
        </>
      )}

      {/* ============================ TEAM TAB ============================ */}
      {viewTab === "team" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="bg-white rounded-[18px] border border-[#EAE4DC] p-5 space-y-4">
              <div className="space-y-0.5">
                <h2 className="font-display text-[16px] font-bold text-[#1C1917]">
                  {t.staffTitle}
                </h2>
                <p className="text-[12px]" style={{ color: MUTED }}>
                  <BidiText text={t.staffSub} lang={lang} />
                </p>
              </div>
              {summary.staffBreakdown.length === 0 ? (
                <p className="text-[13px]" style={{ color: MUTED }}>
                  {t.staffEmpty}
                </p>
              ) : (
                <div className="space-y-3">
                  {summary.staffBreakdown.map((row) => {
                    const widthPct = Math.max(
                      6,
                      Math.round((row.total / maxStaffTotal) * 100)
                    );
                    const label =
                      row.label === "staff"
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
                          ? "هدية عيد ميلاد"
                          : "Birthday bonus"
                        : row.label;
                    return (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-3 text-[13px]">
                          <span className="font-semibold text-[#1C1917] truncate">
                            {label}
                          </span>
                          <div className="flex items-center gap-2.5 tabular-nums shrink-0 text-[12px]">
                            <span className="text-[#57534E]">
                              {row.stamps} {t.earns}
                            </span>
                            <span className="text-[#57534E]">
                              {row.redeems} {t.redeems}
                            </span>
                            <strong className="text-[#1C1917]">{row.total}</strong>
                          </div>
                        </div>
                        <div className="h-2 rounded-full bg-[#F2EEE9] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#A8532A]"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="bg-white rounded-[18px] border border-[#EAE4DC] p-5 space-y-4">
              <div className="space-y-0.5">
                <h2 className="font-display text-[16px] font-bold text-[#1C1917]">
                  {t.fraudTitle}
                </h2>
                <p className="text-[12px]" style={{ color: MUTED }}>
                  {t.fraudSub}
                </p>
              </div>
              {summary.fraudAlerts.length === 0 ? (
                <div className="rounded-[12px] bg-[#1F7A4D]/8 border border-[#1F7A4D]/25 px-3.5 py-3 text-[13px] font-semibold text-[#1F7A4D]">
                  {t.fraudClear}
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
            <section className="bg-white rounded-[18px] border border-[#EAE4DC] p-5 space-y-4">
              <div className="space-y-0.5">
                <h2 className="font-display text-[16px] font-bold text-[#1C1917]">
                  {t.branchTitle}
                </h2>
                <p className="text-[12px]" style={{ color: MUTED }}>
                  {t.branchSub}
                </p>
              </div>
              <div className="space-y-3">
                {summary.branchBreakdown.map((row) => {
                  const widthPct = Math.max(
                    6,
                    Math.round((row.total / maxBranchTotal) * 100)
                  );
                  return (
                    <div key={row.label} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-[13px]">
                        <span className="font-semibold text-[#1C1917] truncate">
                          {row.label}
                        </span>
                        <div className="flex items-center gap-2.5 tabular-nums shrink-0 text-[12px]">
                          <span className="text-[#57534E]">
                            {row.stamps} {t.earns}
                          </span>
                          <span className="text-[#57534E]">
                            {row.redeems} {t.redeems}
                          </span>
                          <strong className="text-[#1C1917]">{row.total}</strong>
                        </div>
                      </div>
                      <div className="h-2 rounded-full bg-[#F2EEE9] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#1C1917]"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {/* ============================ REVIEWS TAB ============================ */}
      {viewTab === "reviews" && (
        <section className="bg-white rounded-[18px] border border-[#EAE4DC] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="font-display text-[16px] font-bold text-[#1C1917]">
                <BidiText text={t.reviewsTitle} lang={lang} />
              </h2>
              <p className="text-[12px]" style={{ color: MUTED }}>
                <BidiText text={t.reviewsSub} lang={lang} />
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-[12px] bg-[#F4EFE8] border border-[#EAE4DC] self-start shrink-0">
              {(
                [
                  { key: "all" as const, label: `${t.filterAll} (${feedbackItems.length})` },
                  {
                    key: "open" as const,
                    label: `${t.filterOpen} (${unresolvedFeedbackCount})`,
                  },
                  {
                    key: "resolved" as const,
                    label: `${t.filterResolved} (${
                      feedbackItems.length - unresolvedFeedbackCount
                    })`,
                  },
                ] as const
              ).map((item) => {
                const active = feedbackFilter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFeedbackFilter(item.key)}
                    className={`h-[32px] px-2.5 rounded-[8px] text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? "bg-white text-[#1C1917] shadow-sm"
                        : "text-[#57534E] hover:text-[#1C1917]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {feedbackItems.length === 0 ? (
            <div className="rounded-[12px] bg-[#1F7A4D]/8 border border-[#1F7A4D]/25 px-3.5 py-3 text-[13px] font-semibold text-[#1F7A4D]">
              {t.reviewsEmpty}
            </div>
          ) : filteredFeedback.length === 0 ? (
            <p className="text-[13px] py-4 text-center" style={{ color: MUTED }}>
              {t.reviewsEmptyFiltered}
            </p>
          ) : (
            <div className="space-y-2.5">
              {filteredFeedback.slice(0, 30).map((item) => {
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
                        ? "bg-[#FAF8F6] border-[#EAE4DC] opacity-80"
                        : "bg-amber-50/70 border-amber-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="px-2 py-0.5 rounded-full bg-white border border-amber-200 text-[12px] font-bold text-amber-800 shrink-0"
                          dir="ltr"
                        >
                          {"★".repeat(item.rating)}
                          {"☆".repeat(3 - Math.min(3, item.rating))} {item.rating}/5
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
                      <p
                        className="text-[13px] text-[#1C1917] leading-relaxed"
                        dir="auto"
                      >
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
                          {t.whatsapp}
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={fbBusyId === item.id}
                        onClick={() => void toggleFeedbackResolved(item)}
                        className="inline-flex items-center min-h-[38px] px-3 rounded-[10px] bg-white border border-[#EAE4DC] text-[12px] font-semibold text-[#1C1917] cursor-pointer disabled:opacity-60"
                      >
                        {item.resolved ? t.resolved : t.markResolved}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      <p className="text-[11.5px] leading-relaxed" style={{ color: MUTED }}>
        {t.footnote}
        {summary.capped ? ` ${t.capped}` : ""}
        {shopName ? ` · ${shopName}` : ""}
      </p>
    </div>
  );
}
