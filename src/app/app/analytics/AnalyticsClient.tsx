"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n";
import { BidiText } from "@/components/BidiText";
import { shiftKey, type CardFilter } from "@/lib/analytics";
import type { AnalyticsV1Summary, HourBandKey } from "@/lib/analytics-v1";
import { cleanWhatsappDigits, type PrivateFeedbackItem } from "@/lib/shop-extras";

const AR_LOCALE = "ar-EG-u-nu-latn";

const copy = {
  en: {
    pageTitle: "Analytics — Seal",
    tabOverview: "Overview",
    tabTeam: "Team & activity",
    tabReviews: "Reviews",
    today: "Today",
    d7: "7D",
    d30: "30D",
    d90: "90D",
    custom: "Custom",
    from: "From",
    to: "To",
    cardLabel: "Card",
    allCards: "All",
    stampCard: "Stamps",
    pointsCard: "Points",
    rangeSummary: (from: string, to: string, pFrom: string, pTo: string) =>
      `${from} – ${to} · vs ${pFrom} – ${pTo}`,
    glossaryBtn: "How these numbers work",
    glossaryTitle: "How these numbers work",
    glossaryItems: [
      { term: "Visit day", def: "One customer, one Cairo calendar day. A second stamp the same day is not a second visit day." },
      { term: "Member", def: "A customer record registered on this shop." },
      { term: "Active member", def: "A member with at least one visit day inside the selected range." },
      { term: "New member", def: "A member record created inside the selected range (joined vs stamped)." },
      { term: "Dormant 21+", def: "A member who visited at least once and whose last visit day is 21+ days before the range end." },
      { term: "Reachable", def: "A member holding an active wallet pass (Apple or Google) who can receive a push." },
      { term: "Repeat rate", def: "Active members with 2+ visit days in the range, divided by active members." },
      { term: "Visit days per member", def: "Total visit days in the range divided by active members." },
      { term: "Returning share", def: "Visit days from members who had a visit day before this range, divided by all visit days in the range." },
      { term: "Outstanding points", def: "Current points balance across members — what the shop still owes." },
    ],
    // Core Health Row 1
    membersTitle: "Members",
    membersSub: "customers on this shop",
    activeTitle: "Active",
    activeSub: "with 1+ visit day",
    newTitle: "New",
    newSub: "joined in this period",
    newJoinedStamped: (j: number, s: number) => `${j} joined · ${s} stamped`,
    dormantTitle: "Dormant 21+",
    dormantSub: "21+ days since last visit",
    // Core Health Row 2
    repeatTitle: "Repeat rate",
    repeatSub: "active with 2+ visit days",
    vpmTitle: "Visit days / member",
    vpmSub: (vd: number) => `${vd.toLocaleString("en-US")} visit days total`,
    returningTitle: "Returning share",
    returningSub: "visit days from prior regulars",
    zeroPeriod: "No visit days recorded in this period",
    lastVisitWas: (d: string) => `Last visit: ${d}`,
    // Needs Action Now
    actionHeading: "Needs action now",
    actionNear: "One step from a reward",
    actionNearBtn: "Open reminder list",
    actionWaiting: "Reward waiting, not redeemed",
    actionWaitingBtn: "Open ready list",
    actionDormant: "Dormant 21+ days",
    actionDormantBtn: "Open win-back list",
    actionComplaints: "Open Review Shield complaints (1–3★)",
    actionComplaintsBtn: "Open complaints",
    reachableLine: (n: number) => (n === 0 ? "0 reachable" : `${n} reachable`),
    // Traffic
    trafficTitle: "Traffic",
    tabByDay: "By day",
    tabByWeekday: "By weekday",
    tabByHour: "By hour",
    visitDaysUnit: "visit days",
    stampsUnit: "stamps",
    peakDay: (day: string) => `Peak: ${day}`,
    daysShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    hourBands: {
      before12: "Before 12",
      "12to4": "12 – 4",
      "4to8": "4 – 8",
      after8: "After 8",
    } as Record<HourBandKey, string>,
    // Rewards
    rewardsHeading: "Rewards",
    pointsHeading: "Rewards & points",
    rewardsEarned: "Rewards earned",
    rewardsEarnedSub: "completed targets in range",
    rewardsRedeemed: "Rewards redeemed",
    rewardsRedeemedSub: (rate: number) => `${rate}% redemption rate`,
    rewardsWaiting: "Rewards waiting",
    rewardsWaitingSub: "ready to claim now",
    pointsIssued: "Points issued",
    pointsIssuedSub: "earned in this period",
    pointsRedeemed: "Points redeemed",
    outstandingTitle: "Outstanding points",
    outstandingSub: "what the shop owes",
    // Team & activity
    staffTitle: "Staff PIN activity",
    staffSub: "Earns and redeems logged by each cashier PIN.",
    staffEmpty: "No staff actions in this period.",
    earns: "earns",
    redeems: "redeems",
    actionsUnit: "actions",
    flagsTitle: "Integrity flags",
    flagsSub: "Rapid repeats (3+ stamps in 60m or 2+ redeems in 24h), merged per member.",
    flagsClear: "All clear — no rapid repeats detected.",
    activityTitle: "Recent activity",
    filterMemberPlaceholder: "Filter by member name…",
    filterTypeAll: "All",
    filterTypeStamp: "Stamps",
    filterTypeRedeem: "Redeems",
    noActivity: "No matching activity in this period.",
    // Reviews
    reviewsTitle: "Private feedback inbox (Review Shield)",
    reviewsSub: "1–3★ ratings stay private here so you can resolve issues directly.",
    reviewsEmpty: "No private complaints yet.",
    filterOpen: "Open",
    filterResolved: "Resolved",
    whatsapp: "Open in WhatsApp",
    markResolved: "Mark resolved",
    resolved: "Resolved ✓",
  },
  ar: {
    pageTitle: "التحليلات — سيل",
    tabOverview: "الملخص",
    tabTeam: "الفريق والنشاط",
    tabReviews: "التقييمات",
    today: "اليوم",
    d7: "7 أيام",
    d30: "30 يوم",
    d90: "90 يوم",
    custom: "مخصص",
    from: "من",
    to: "إلى",
    cardLabel: "الكارت",
    allCards: "الكل",
    stampCard: "الأختام",
    pointsCard: "النقاط",
    rangeSummary: (from: string, to: string, pFrom: string, pTo: string) =>
      `${from} – ${to} · مقارنة بـ ${pFrom} – ${pTo}`,
    glossaryBtn: "كيف تُحسب الأرقام؟",
    glossaryTitle: "كيف تُحسب الأرقام",
    glossaryItems: [
      { term: "يوم الزيارة", def: "عميل واحد في يوم تقويمي واحد بتوقيت القاهرة. الختم التاني في نفس اليوم لا يُحسب يوم زيارة إضافي." },
      { term: "العضو", def: "سجل عميل مسجّل على هذا المحل." },
      { term: "العضو النشط", def: "عضو له يوم زيارة واحد على الأقل داخل الفترة المحددة." },
      { term: "العضو الجديد", def: "عميل اتسجّل خلال الفترة المحددة (سجّل مقابل اتختم له)." },
      { term: "غائب 21+ يوم", def: "عضو زار المحل مرة واحدة على الأقل وآخر يوم زيارة له قبل نهاية الفترة بـ 21 يوم أو أكثر." },
      { term: "قابل للوصول", def: "عضو معه كارت محفظة نشط (Apple أو Google) يمكن إرسال إشعار له." },
      { term: "معدل التكرار", def: "الأعضاء النشطون بيومين زيارة أو أكثر ÷ إجمالي الأعضاء النشطين." },
      { term: "أيام الزيارة / عضو", def: "إجمالي أيام الزيارة في الفترة ÷ الأعضاء النشطين." },
      { term: "نسبة العائدين", def: "أيام زيارة الأعضاء الذين زاروا قبل بداية الفترة ÷ كل أيام الزيارة في الفترة." },
      { term: "النقاط المستحقة", def: "إجمالي رصيد النقاط الحالي عند العملاء — ما يدين به المحل." },
    ],
    membersTitle: "الأعضاء",
    membersSub: "عملاء مسجلين بالمحل",
    activeTitle: "نشطين",
    activeSub: "لهم يوم زيارة+ بالفترة",
    newTitle: "جدد",
    newSub: "انضموا خلال الفترة",
    newJoinedStamped: (j: number, s: number) => `${j} سجلوا · ${s} اتختم لهم`,
    dormantTitle: "غائبين 21+",
    dormantSub: "غابوا 21 يوم فأكثر",
    repeatTitle: "معدل التكرار",
    repeatSub: "نشطين بزيارتين أو أكثر",
    vpmTitle: "أيام الزيارة / عضو",
    vpmSub: (vd: number) => `إجمالي ${vd.toLocaleString("en-US")} يوم زيارة`,
    returningTitle: "نسبة العائدين",
    returningSub: "أيام زيارة عملاء سابقين",
    zeroPeriod: "لا توجد أيام زيارة مسجلة في هذه الفترة",
    lastVisitWas: (d: string) => `آخر زيارة: ${d}`,
    actionHeading: "يحتاج تدخل الآن",
    actionNear: "على بعد خطوة من المكافأة",
    actionNearBtn: "افتح قائمة التذكير",
    actionWaiting: "مكافأة جاهزة لم تُصرف",
    actionWaitingBtn: "افتح قائمة الجاهزين",
    actionDormant: "غابوا 21 يوم فأكثر",
    actionDormantBtn: "افتح قائمة الاسترجاع",
    actionComplaints: "شكاوى خاصة مفتوحة (1–3 نجوم)",
    actionComplaintsBtn: "افتح الشكاوى",
    reachableLine: (n: number) => (n === 0 ? "0 قابل للوصول" : `${n} قابل للوصول`),
    trafficTitle: "حركة الزيارات",
    tabByDay: "باليوم",
    tabByWeekday: "بأيام الأسبوع",
    tabByHour: "بالساعة",
    visitDaysUnit: "يوم زيارة",
    stampsUnit: "ختم",
    peakDay: (day: string) => `الذروة: ${day}`,
    daysShort: ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"],
    hourBands: {
      before12: "قبل 12",
      "12to4": "12 – 4",
      "4to8": "4 – 8",
      after8: "بعد 8",
    } as Record<HourBandKey, string>,
    rewardsHeading: "المكافآت",
    pointsHeading: "المكافآت والنقاط",
    rewardsEarned: "مكافآت مستحقة",
    rewardsEarnedSub: "أهداف مكتملة بالفترة",
    rewardsRedeemed: "مكافآت مصروفة",
    rewardsRedeemedSub: (rate: number) => `نسبة الصرف ${rate}%`,
    rewardsWaiting: "مكافآت منتظرة",
    rewardsWaitingSub: "جاهزة للاستلام الآن",
    pointsIssued: "نقاط مُضافة",
    pointsIssuedSub: "خلال هذه الفترة",
    pointsRedeemed: "نقاط مصروفة",
    outstandingTitle: "نقاط مستحقة للعملاء",
    outstandingSub: "التزام على المحل",
    staffTitle: "نشاط أكواد الموظفين",
    staffSub: "الإضافات والصرف المسجلة بكل كود PIN.",
    staffEmpty: "لا يوجد نشاط موظفين في هذه الفترة.",
    earns: "إضافة",
    redeems: "صرف",
    actionsUnit: "حركة",
    flagsTitle: "تنبيهات التكرار",
    flagsSub: "تكرار سريع (3+ أختام في ساعة أو 2+ صرف في 24 ساعة) مدمج لكل عميل.",
    flagsClear: "الوضع تمام — لا توجد تنبيهات تكرار.",
    activityTitle: "آخر الحركات",
    filterMemberPlaceholder: "ابحث باسم العميل…",
    filterTypeAll: "الكل",
    filterTypeStamp: "أختام",
    filterTypeRedeem: "صرف مكافأة",
    noActivity: "لا توجد حركات مطابقة في هذه الفترة.",
    reviewsTitle: "التقييمات والشكاوى الخاصة (Review Shield)",
    reviewsSub: "التقييمات من 1 إلى 3 نجوم بتوصلك هنا في سرية للمتابعة.",
    reviewsEmpty: "لا توجد شكاوى خاصة حالياً.",
    filterOpen: "مفتوحة",
    filterResolved: "تم الحل",
    whatsapp: "افتح في واتساب",
    markResolved: "تحديد كـ تم الحل",
    resolved: "تم الحل ✓",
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

function pctDelta(now: number, before: number): { label: string; dir: "up" | "down" | "flat" } | null {
  if (before === 0 && now === 0) return { label: "0%", dir: "flat" };
  if (before <= 0) return now > 0 ? { label: `+${now}`, dir: "up" } : null;
  const pct = Math.round(((now - before) / before) * 100);
  if (pct > 0) return { label: `↑ +${pct}%`, dir: "up" };
  if (pct < 0) return { label: `↓ ${pct}%`, dir: "down" };
  return { label: "0%", dir: "flat" };
}

function diffDelta(now: number, before: number, suffix = ""): { label: string; dir: "up" | "down" | "flat" } {
  const diff = Math.round((now - before) * 10) / 10;
  if (diff > 0) return { label: `↑ +${diff}${suffix}`, dir: "up" };
  if (diff < 0) return { label: `↓ ${diff}${suffix}`, dir: "down" };
  return { label: `0${suffix}`, dir: "flat" };
}

function DeltaPill({ delta }: { delta: { label: string; dir: "up" | "down" | "flat" } | null }) {
  if (!delta) return null;
  const cls =
    delta.dir === "up"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : delta.dir === "down"
      ? "bg-red-50 text-[#B4342A] border-red-200"
      : "bg-stone-100 text-[#57534E] border-stone-200";
  return (
    <span
      dir="ltr"
      className={`inline-flex items-center px-1.5 py-0.5 rounded-full border text-[11px] font-semibold tabular-nums shrink-0 ${cls}`}
    >
      {delta.label}
    </span>
  );
}

export function AnalyticsClient({
  summary,
  today,
  shopId,
  shopName,
  initialFeedback = [],
}: {
  summary: AnalyticsV1Summary;
  today: string;
  shopId: string;
  shopName?: string;
  initialFeedback?: PrivateFeedbackItem[];
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang];

  const [busy, setBusy] = useState(false);
  const [viewTab, setViewTab] = useState<"overview" | "team" | "reviews">("overview");
  const [trafficTab, setTrafficTab] = useState<"day" | "weekday" | "hour">("day");
  const [selectedDayIdx, setSelectedDayIdx] = useState<number | null>(null);
  const [showGlossary, setShowGlossary] = useState(false);

  // Team & activity filters
  const [memberQuery, setMemberQuery] = useState("");
  const [eventFilter, setEventFilter] = useState<"all" | "stamp" | "redeem">("all");

  // Private feedback state
  const [feedbackItems, setFeedbackItems] = useState<PrivateFeedbackItem[]>(initialFeedback);
  const [feedbackFilter, setFeedbackFilter] = useState<"all" | "open" | "resolved">("all");
  const [fbBusyId, setFbBusyId] = useState<string | null>(null);

  const presets = useMemo(
    () => [
      { key: "today", label: t.today, from: today, to: today },
      { key: "7d", label: t.d7, from: shiftKey(today, -6), to: today },
      { key: "30d", label: t.d30, from: shiftKey(today, -29), to: today },
      { key: "90d", label: t.d90, from: shiftKey(today, -89), to: today },
    ],
    [t.d30, t.d7, t.d90, t.today, today]
  );

  const activePreset = presets.find(
    (p) => p.from === summary.from && p.to === summary.to
  );
  const [showCustomDates, setShowCustomDates] = useState(!activePreset);

  useEffect(() => {
    setBusy(false);
    setSelectedDayIdx(null);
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
    setBusy(true);
    router.push(`/app/analytics?${params.toString()}`);
  }

  async function toggleFeedbackResolved(item: PrivateFeedbackItem) {
    setFbBusyId(item.id);
    const nextResolved = !item.resolved;
    try {
      const res = await fetch("/api/owner/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId,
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

  const unresolvedFeedbackCount = feedbackItems.filter((i) => !i.resolved).length;
  const filteredFeedback = useMemo(() => {
    if (feedbackFilter === "open") return feedbackItems.filter((i) => !i.resolved);
    if (feedbackFilter === "resolved") return feedbackItems.filter((i) => i.resolved);
    return feedbackItems;
  }, [feedbackFilter, feedbackItems]);

  const filteredRecent = useMemo(() => {
    const q = memberQuery.trim().toLowerCase();
    return summary.recent.filter((item) => {
      if (eventFilter !== "all" && item.kind !== eventFilter) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [eventFilter, memberQuery, summary.recent]);

  const dailyMax = summary.daily.reduce((m, d) => Math.max(m, d.visitDays), 0);
  const weekdayMax = summary.weekdays.reduce((m, d) => Math.max(m, d.visitDays), 0);
  const peakWeekday =
    weekdayMax > 0
      ? summary.weekdays.reduce((best, cur) =>
          cur.visitDays > best.visitDays ? cur : best
        )
      : null;
  const hourMax = summary.hours.reduce((m, h) => Math.max(m, h.count), 0);
  const totalStaffActions = summary.staff.reduce((s, r) => s + r.total, 0) || 1;
  const redemptionRate =
    summary.rewardsEarned > 0
      ? Math.min(100, Math.round((summary.rewardsRedeemed / summary.rewardsEarned) * 100))
      : 0;

  // Tick indices for mobile (at most 4 ticks) vs desktop
  const tickIndices = useMemo(() => {
    const n = summary.daily.length;
    if (n <= 4) return new Set(summary.daily.map((_, i) => i));
    return new Set([0, Math.floor((n - 1) / 3), Math.floor(((n - 1) * 2) / 3), n - 1]);
  }, [summary.daily]);

  return (
    <div className="space-y-5 pb-10">
      {/* 1. HEADER: Tabs + Range Control (Today/7D/30D/90D/Custom) + Exact Dates + Glossary ? */}
      <div className="space-y-2.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <div
              role="tablist"
              aria-label={lang === "ar" ? "أقسام التحليلات" : "Analytics views"}
              className="inline-flex flex-wrap gap-1 p-1 rounded-[14px] bg-[#EFEAE2] border border-[#E5DDD2]"
            >
              {(
                [
                  { key: "overview" as const, label: t.tabOverview },
                  {
                    key: "team" as const,
                    label: t.tabTeam,
                    badge: summary.fraudFlags.length > 0 ? summary.fraudFlags.length : undefined,
                  },
                  {
                    key: "reviews" as const,
                    label: t.tabReviews,
                    badge: unresolvedFeedbackCount > 0 ? unresolvedFeedbackCount : undefined,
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
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowGlossary((v) => !v)}
              aria-expanded={showGlossary}
              title={t.glossaryBtn}
              className="min-h-[38px] px-3 rounded-[12px] border border-[#E5DDD2] bg-white text-[12.5px] font-semibold text-[#57534E] hover:text-[#1C1917] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span className="w-4 h-4 rounded-full border border-[#C9B9A6] inline-flex items-center justify-center text-[11px] font-bold">
                ?
              </span>
              <span className="hidden sm:inline">{t.glossaryBtn}</span>
            </button>
          </div>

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

        {/* Exact Range + Comparison Window Line */}
        {viewTab !== "reviews" && (
          <p className="text-[12.5px] text-[#57534E] tabular-nums">
            {t.rangeSummary(
              dateLabel(summary.from, lang),
              dateLabel(summary.to, lang),
              dateLabel(summary.prevFrom, lang),
              dateLabel(summary.prevTo, lang)
            )}
            {shopName ? ` · ${shopName}` : ""}
          </p>
        )}

        {/* How these numbers work Glossary Drawer */}
        {showGlossary && (
          <div className="rounded-[16px] bg-white border border-[#E5DDD2] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[15px] font-bold text-[#1C1917]">
                {t.glossaryTitle}
              </h2>
              <button
                type="button"
                onClick={() => setShowGlossary(false)}
                className="text-[12px] font-semibold text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                ✕
              </button>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-[12.5px]">
              {t.glossaryItems.map((g) => (
                <div key={g.term} className="space-y-0.5">
                  <dt className="font-semibold text-[#1C1917]">{g.term}</dt>
                  <dd className="text-[#57534E] leading-snug">{g.def}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {/* Custom dates & dual-card filter */}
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
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.cardLabel}>
                  <span className="text-[11px] font-semibold text-[#57534E] me-1">{t.cardLabel}:</span>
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

      {/* ============================ OVERVIEW (ACT -> DIAGNOSE) ============================ */}
      {viewTab === "overview" && (
        <>
          {/* 2. CORE HEALTH — Row 1: Members, Active, New, Dormant 21+ */}
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Members */}
              <div className="bg-white rounded-[16px] border border-[#E9E5DF] p-4 flex flex-col justify-between gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[#57534E]">{t.membersTitle}</span>
                  <DeltaPill delta={pctDelta(summary.totalMembers, summary.prevTotalMembers)} />
                </div>
                <div>
                  <p className="text-[28px] leading-none font-bold tabular-nums text-[#1C1917]">
                    {summary.totalMembers.toLocaleString("en-US")}
                  </p>
                  <p className="mt-1.5 text-[12px] text-[#57534E]">{t.membersSub}</p>
                </div>
              </div>

              {/* Active */}
              <div className="bg-white rounded-[16px] border border-[#E9E5DF] p-4 flex flex-col justify-between gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[#57534E]">{t.activeTitle}</span>
                  <DeltaPill delta={pctDelta(summary.activeMembers, summary.prevActiveMembers)} />
                </div>
                <div>
                  <p className="text-[28px] leading-none font-bold tabular-nums text-[#1C1917]">
                    {summary.activeMembers.toLocaleString("en-US")}
                  </p>
                  <p className="mt-1.5 text-[12px] text-[#57534E]">{t.activeSub}</p>
                </div>
              </div>

              {/* New (shows both joined and stamped when they differ) */}
              <div className="bg-white rounded-[16px] border border-[#E9E5DF] p-4 flex flex-col justify-between gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[#57534E]">{t.newTitle}</span>
                  <DeltaPill delta={pctDelta(summary.newJoined, summary.prevNewJoined)} />
                </div>
                <div>
                  <p className="text-[28px] leading-none font-bold tabular-nums text-[#1C1917]">
                    {summary.newJoined.toLocaleString("en-US")}
                  </p>
                  <p className="mt-1.5 text-[12px] text-[#57534E]">
                    {summary.newJoined !== summary.newStamped
                      ? t.newJoinedStamped(summary.newJoined, summary.newStamped)
                      : t.newSub}
                  </p>
                </div>
              </div>

              {/* Dormant 21+ */}
              <div className="bg-white rounded-[16px] border border-[#E9E5DF] p-4 flex flex-col justify-between gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[#57534E]">{t.dormantTitle}</span>
                  <DeltaPill delta={pctDelta(summary.dormant, summary.prevDormant)} />
                </div>
                <div>
                  <p className="text-[28px] leading-none font-bold tabular-nums text-[#1C1917]">
                    {summary.dormant.toLocaleString("en-US")}
                  </p>
                  <p className="mt-1.5 text-[12px] text-[#57534E]">{t.dormantSub}</p>
                </div>
              </div>
            </div>

            {/* 2. CORE HEALTH — Row 2: Repeat rate, Visit days / member, Returning share */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Repeat rate */}
              <div className="bg-white rounded-[16px] border border-[#E9E5DF] p-4 flex flex-col justify-between gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[#57534E]">{t.repeatTitle}</span>
                  <DeltaPill delta={diffDelta(summary.repeatRate, summary.prevRepeatRate, "%")} />
                </div>
                <div>
                  <p className="text-[26px] leading-none font-bold tabular-nums text-[#1C1917]" dir="ltr">
                    {summary.repeatRate}%
                  </p>
                  <p className="mt-1.5 text-[12px] text-[#57534E]">{t.repeatSub}</p>
                </div>
              </div>

              {/* Visit days per member */}
              <div className="bg-white rounded-[16px] border border-[#E9E5DF] p-4 flex flex-col justify-between gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[#57534E]">{t.vpmTitle}</span>
                  <DeltaPill delta={diffDelta(summary.visitsPerMember, summary.prevVisitsPerMember)} />
                </div>
                <div>
                  <p className="text-[26px] leading-none font-bold tabular-nums text-[#1C1917]" dir="ltr">
                    {summary.visitsPerMember}
                  </p>
                  <p className="mt-1.5 text-[12px] text-[#57534E]">
                    {summary.visitDays === 0
                      ? summary.lastVisitDate
                        ? `${t.zeroPeriod} · ${t.lastVisitWas(dateLabel(summary.lastVisitDate, lang))}`
                        : t.zeroPeriod
                      : t.vpmSub(summary.visitDays)}
                  </p>
                </div>
              </div>

              {/* Returning share */}
              <div className="bg-white rounded-[16px] border border-[#E9E5DF] p-4 flex flex-col justify-between gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[#57534E]">{t.returningTitle}</span>
                  <DeltaPill
                    delta={
                      summary.source === "rpc"
                        ? diffDelta(summary.returningShare, summary.prevReturningShare, "%")
                        : null
                    }
                  />
                </div>
                <div>
                  <p className="text-[26px] leading-none font-bold tabular-nums text-[#1C1917]" dir="ltr">
                    {summary.returningShare}%
                  </p>
                  <p className="mt-1.5 text-[12px] text-[#57534E]">{t.returningSub}</p>
                </div>
              </div>
            </div>
          </div>

          {/* 3. NEEDS ACTION NOW — Directly under Core Health (Act first) */}
          <section className="bg-white rounded-[18px] border border-[#E9E5DF] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#F0ECE6]">
              <h2 className="font-display text-[16px] font-bold text-[#1C1917]">
                {t.actionHeading}
              </h2>
            </div>
            <div className="divide-y divide-[#F0ECE6]">
              {/* Row 1: One step from a reward */}
              <div className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-[12px] bg-[#F7F3EF] border border-[#E9E5DF] text-[17px] font-bold tabular-nums text-[#1C1917] inline-flex items-center justify-center shrink-0">
                    {summary.actions.oneStepAway.count}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[#1C1917]">{t.actionNear}</p>
                    <p className="text-[12px] text-[#57534E]">
                      {t.reachableLine(summary.actions.oneStepAway.reachable)}
                    </p>
                  </div>
                </div>
                <Link
                  href="/app/messages"
                  className="min-h-[40px] px-4 rounded-[10px] border border-[#E7DFD6] bg-white hover:border-[#A8532A]/40 text-[#1C1917] text-[13px] font-semibold inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  {t.actionNearBtn}
                </Link>
              </div>

              {/* Row 2: Reward waiting, not redeemed */}
              <div className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-[12px] bg-[#F7F3EF] border border-[#E9E5DF] text-[17px] font-bold tabular-nums text-[#1C1917] inline-flex items-center justify-center shrink-0">
                    {summary.actions.rewardWaiting.count}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[#1C1917]">{t.actionWaiting}</p>
                    <p className="text-[12px] text-[#57534E]">
                      {t.reachableLine(summary.actions.rewardWaiting.reachable)}
                    </p>
                  </div>
                </div>
                <Link
                  href="/app/messages"
                  className="min-h-[40px] px-4 rounded-[10px] border border-[#E7DFD6] bg-white hover:border-[#A8532A]/40 text-[#1C1917] text-[13px] font-semibold inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  {t.actionWaitingBtn}
                </Link>
              </div>

              {/* Row 3: Dormant 21+ days */}
              <div className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-[12px] bg-[#F7F3EF] border border-[#E9E5DF] text-[17px] font-bold tabular-nums text-[#1C1917] inline-flex items-center justify-center shrink-0">
                    {summary.actions.dormant21.count}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[#1C1917]">{t.actionDormant}</p>
                    <p className="text-[12px] text-[#57534E]">
                      {t.reachableLine(summary.actions.dormant21.reachable)}
                    </p>
                  </div>
                </div>
                <Link
                  href="/app/messages"
                  className="min-h-[40px] px-4 rounded-[10px] border border-[#E7DFD6] bg-white hover:border-[#A8532A]/40 text-[#1C1917] text-[13px] font-semibold inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  {t.actionDormantBtn}
                </Link>
              </div>

              {/* Row 4: Open Review Shield complaints (1-3 stars) when > 0 */}
              {unresolvedFeedbackCount > 0 && (
                <div className="px-5 py-3.5 bg-amber-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-[12px] bg-amber-100 border border-amber-200 text-[17px] font-bold tabular-nums text-amber-950 inline-flex items-center justify-center shrink-0">
                      {unresolvedFeedbackCount}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-amber-950">
                        {t.actionComplaints}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewTab("reviews")}
                    className="min-h-[40px] px-4 rounded-[10px] bg-amber-900 hover:bg-amber-950 text-white text-[13px] font-semibold inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    {t.actionComplaintsBtn}
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* 4. TRAFFIC — One card, three tabs: By day | By weekday | By hour */}
          <section className="bg-white rounded-[18px] border border-[#E9E5DF] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[16px] font-bold text-[#1C1917]">
                  {t.trafficTitle}
                </h2>
                <p className="text-[12px] text-[#57534E]">
                  {summary.visitDays === 0
                    ? summary.lastVisitDate
                      ? `${t.zeroPeriod} · ${t.lastVisitWas(dateLabel(summary.lastVisitDate, lang))}`
                      : t.zeroPeriod
                    : `${summary.visitDays.toLocaleString("en-US")} ${t.visitDaysUnit}`}
                </p>
              </div>

              <div
                role="tablist"
                aria-label={t.trafficTitle}
                className="inline-flex flex-wrap gap-1 p-1 rounded-[12px] bg-[#F4EFE8] border border-[#EAE4DC] self-start"
              >
                {(
                  [
                    ["day", t.tabByDay],
                    ["weekday", t.tabByWeekday],
                    ["hour", t.tabByHour],
                  ] as const
                ).map(([key, label]) => {
                  const active = trafficTab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTrafficTab(key)}
                      className={`h-[34px] px-3 rounded-[9px] text-[12.5px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? "bg-white text-[#A8532A] shadow-sm"
                          : "text-[#57534E] hover:text-[#1C1917]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tab 1: By day (CSS flex bars >= 6px wide, 12px labels, max 4 ticks on <420px) */}
            {trafficTab === "day" && (
              <div className="space-y-3">
                {selectedDayIdx !== null && summary.daily[selectedDayIdx] && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[10px] bg-[#1C1917] text-white text-[12.5px] font-medium tabular-nums">
                    <span>{dateLabel(summary.daily[selectedDayIdx].key, lang)}</span>
                    <span className="text-white/50">·</span>
                    <strong>
                      {summary.daily[selectedDayIdx].visitDays} {t.visitDaysUnit}
                    </strong>
                  </div>
                )}

                <div className="w-full overflow-x-auto pb-1" dir="ltr">
                  <div
                    className="flex items-end gap-[3px] h-[160px] border-b border-[#E9E5DF] pt-4"
                    style={{
                      minWidth: summary.daily.length > 35 ? `${summary.daily.length * 10}px` : "100%",
                    }}
                  >
                    {summary.daily.map((pt, idx) => {
                      const pct = dailyMax > 0 ? Math.round((pt.visitDays / dailyMax) * 100) : 0;
                      const isZero = pt.visitDays === 0;
                      const isSelected = selectedDayIdx === idx;
                      return (
                        <button
                          key={pt.key}
                          type="button"
                          onClick={() => setSelectedDayIdx(isSelected ? null : idx)}
                          title={`${dateLabel(pt.key, lang)}: ${pt.visitDays} ${t.visitDaysUnit}`}
                          className="flex-1 min-w-[6px] h-full flex flex-col items-center justify-end group cursor-pointer"
                        >
                          <span
                            className={`w-full rounded-t-[4px] transition-colors ${
                              isSelected
                                ? "bg-[#1C1917]"
                                : isZero
                                ? "bg-[#E5DED5]"
                                : "bg-[#A8532A] group-hover:bg-[#934621]"
                            }`}
                            style={{
                              height: isZero ? "3px" : `${Math.max(8, pct)}%`,
                            }}
                          />
                        </button>
                      );
                    })}
                  </div>

                  {/* Axis ticks: 12px minimum, at most 4 ticks on <420px */}
                  <div
                    className="flex items-center justify-between pt-2 text-[12px] text-[#57534E] tabular-nums"
                    style={{
                      minWidth: summary.daily.length > 35 ? `${summary.daily.length * 10}px` : "100%",
                    }}
                  >
                    {summary.daily.map((pt, idx) => {
                      const showMobile = tickIndices.has(idx);
                      if (!showMobile) return null;
                      return (
                        <span key={pt.key} className="whitespace-nowrap">
                          {dateLabel(pt.key, lang)}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: By weekday */}
            {trafficTab === "weekday" && (
              <div className="space-y-3">
                {peakWeekday && (
                  <span className="inline-block px-2.5 py-1 rounded-full bg-[#A8532A]/10 text-[#8B411F] text-[12px] font-semibold">
                    {t.peakDay(t.daysShort[peakWeekday.day])}
                  </span>
                )}
                <div className="grid grid-cols-7 gap-2 items-end h-[150px] pt-2">
                  {summary.weekdays.map((item) => {
                    const pct = weekdayMax > 0 ? Math.round((item.visitDays / weekdayMax) * 100) : 0;
                    const isPeak = item.visitDays > 0 && item.visitDays === weekdayMax;
                    return (
                      <div key={item.day} className="flex flex-col items-center justify-end h-full gap-1.5">
                        <span className="text-[12px] font-semibold tabular-nums text-[#57534E]">
                          {item.visitDays}
                        </span>
                        <div className="w-full flex-1 flex items-end justify-center">
                          <div
                            className="w-full max-w-[34px] rounded-t-[6px] transition-all"
                            style={{
                              height: `${item.visitDays > 0 ? Math.max(10, pct) : 4}%`,
                              backgroundColor: isPeak
                                ? "#A8532A"
                                : item.visitDays > 0
                                ? "#D49B7B"
                                : "#ECE7E0",
                            }}
                          />
                        </div>
                        <span className="text-[12px] font-medium text-[#57534E] whitespace-nowrap">
                          {t.daysShort[item.day]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tab 3: By hour (4 bands) */}
            {trafficTab === "hour" && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {summary.hours.map((item) => {
                  const pct = hourMax > 0 ? Math.round((item.count / hourMax) * 100) : 0;
                  const isPeak = item.count > 0 && item.count === hourMax;
                  return (
                    <div
                      key={item.band}
                      className="rounded-[14px] bg-[#F7F3EF] border border-[#E9E5DF] p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-[#57534E]">
                          {t.hourBands[item.band]}
                        </span>
                        <span className="text-[14px] font-bold tabular-nums text-[#1C1917]">
                          {item.count}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E5DED5] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${item.count > 0 ? Math.max(8, pct) : 0}%`,
                            backgroundColor: isPeak ? "#A8532A" : "#8B6F5C",
                          }}
                        />
                      </div>
                      <p className="text-[11.5px] text-[#57534E]">{t.stampsUnit}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 5. REWARDS — Compact strip (adapts cleanly for stamps vs points) */}
          <section className="bg-white rounded-[18px] border border-[#E9E5DF] p-5 space-y-3">
            <h2 className="font-display text-[16px] font-bold text-[#1C1917]">
              {summary.program === "points" ? t.pointsHeading : t.rewardsHeading}
            </h2>

            {summary.program === "points" ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-[14px] bg-[#F7F3EF] border border-[#E9E5DF] p-3.5 space-y-1">
                  <span className="text-[12px] font-semibold text-[#57534E]">{t.pointsIssued}</span>
                  <p className="text-[22px] font-bold tabular-nums text-[#1C1917]">
                    {summary.pointsIssued.toLocaleString("en-US")}
                  </p>
                  <p className="text-[11.5px] text-[#57534E]">{t.pointsIssuedSub}</p>
                </div>
                <div className="rounded-[14px] bg-[#F7F3EF] border border-[#E9E5DF] p-3.5 space-y-1">
                  <span className="text-[12px] font-semibold text-[#57534E]">{t.pointsRedeemed}</span>
                  <p className="text-[22px] font-bold tabular-nums text-[#1C1917]">
                    {summary.pointsRedeemed.toLocaleString("en-US")}
                  </p>
                  <p className="text-[11.5px] text-[#57534E]">{t.rewardsRedeemedSub(redemptionRate)}</p>
                </div>
                <div className="rounded-[14px] bg-[#F7F3EF] border border-[#E9E5DF] p-3.5 space-y-1">
                  <span className="text-[12px] font-semibold text-[#57534E]">{t.rewardsWaiting}</span>
                  <p className="text-[22px] font-bold tabular-nums text-[#1C1917]">
                    {summary.rewardsWaiting.toLocaleString("en-US")}
                  </p>
                  <p className="text-[11.5px] text-[#57534E]">{t.rewardsWaitingSub}</p>
                </div>
                <div className="rounded-[14px] bg-[#F7F3EF] border border-[#E9E5DF] p-3.5 space-y-1">
                  <span className="text-[12px] font-semibold text-[#57534E]">{t.outstandingTitle}</span>
                  <p className="text-[22px] font-bold tabular-nums text-[#1C1917]">
                    {summary.outstandingPoints.toLocaleString("en-US")}
                  </p>
                  <p className="text-[11.5px] text-[#57534E]">{t.outstandingSub}</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-[14px] bg-[#F7F3EF] border border-[#E9E5DF] p-3.5 space-y-1">
                  <span className="text-[12px] font-semibold text-[#57534E]">{t.rewardsEarned}</span>
                  <p className="text-[22px] font-bold tabular-nums text-[#1C1917]">
                    {summary.rewardsEarned.toLocaleString("en-US")}
                  </p>
                  <p className="text-[11.5px] text-[#57534E]">{t.rewardsEarnedSub}</p>
                </div>
                <div className="rounded-[14px] bg-[#F7F3EF] border border-[#E9E5DF] p-3.5 space-y-1">
                  <span className="text-[12px] font-semibold text-[#57534E]">{t.rewardsRedeemed}</span>
                  <p className="text-[22px] font-bold tabular-nums text-[#1C1917]">
                    {summary.rewardsRedeemed.toLocaleString("en-US")}
                  </p>
                  <p className="text-[11.5px] text-[#57534E]">{t.rewardsRedeemedSub(redemptionRate)}</p>
                </div>
                <div className="rounded-[14px] bg-[#F7F3EF] border border-[#E9E5DF] p-3.5 space-y-1">
                  <span className="text-[12px] font-semibold text-[#57534E]">{t.rewardsWaiting}</span>
                  <p className="text-[22px] font-bold tabular-nums text-[#1C1917]">
                    {summary.rewardsWaiting.toLocaleString("en-US")}
                  </p>
                  <p className="text-[11.5px] text-[#57534E]">{t.rewardsWaitingSub}</p>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* ============================ 6. TEAM AND ACTIVITY TAB ============================ */}
      {viewTab === "team" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Staff PIN Breakdown */}
            <section className="bg-white rounded-[18px] border border-[#EAE4DC] p-5 space-y-4">
              <div className="space-y-0.5">
                <h2 className="font-display text-[16px] font-bold text-[#1C1917]">{t.staffTitle}</h2>
                <p className="text-[12px] text-[#57534E]">
                  <BidiText text={t.staffSub} lang={lang} />
                </p>
              </div>
              {summary.staff.length === 0 ? (
                <p className="text-[13px] text-[#57534E]">{t.staffEmpty}</p>
              ) : (
                <div className="space-y-3">
                  {summary.staff.map((row) => {
                    const widthPct = Math.max(4, Math.round((row.total / totalStaffActions) * 100));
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
                          ? "دعوة صديق"
                          : "Referral"
                        : row.label === "birthday"
                        ? lang === "ar"
                          ? "عيد ميلاد"
                          : "Birthday"
                        : row.label;
                    return (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                          <span className="font-semibold text-[#1C1917]">{label}</span>
                          <div className="flex items-center gap-2 tabular-nums text-[12px]">
                            <span className="text-[#57534E]">
                              {row.earns} {t.earns}
                            </span>
                            <span className="text-[#57534E]">
                              {row.redeems} {t.redeems}
                            </span>
                            <strong className="text-[#1C1917]">
                              {row.total} {t.actionsUnit}
                            </strong>
                          </div>
                        </div>
                        <div className="h-2 rounded-full bg-[#F2EEE9] overflow-hidden">
                          <div className="h-full rounded-full bg-[#A8532A]" style={{ width: `${widthPct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Deduplicated Integrity Flags (read-only) */}
            <section className="bg-white rounded-[18px] border border-[#EAE4DC] p-5 space-y-4">
              <div className="space-y-0.5">
                <h2 className="font-display text-[16px] font-bold text-[#1C1917]">{t.flagsTitle}</h2>
                <p className="text-[12px] text-[#57534E]">{t.flagsSub}</p>
              </div>
              {summary.fraudFlags.length === 0 ? (
                <div className="rounded-[12px] bg-[#1F7A4D]/8 border border-[#1F7A4D]/25 px-3.5 py-3 text-[13px] font-semibold text-[#1F7A4D]">
                  {t.flagsClear}
                </div>
              ) : (
                <div className="space-y-2">
                  {summary.fraudFlags.map((flag) => (
                    <div
                      key={flag.memberId}
                      className="rounded-[12px] bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px]"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/app/members/${flag.memberId}`}
                          className="font-semibold text-[#1C1917] hover:underline truncate block"
                        >
                          {flag.memberName}
                        </Link>
                        <p className="text-[12px] text-amber-900">
                          {flag.staffLabel} · {ago(flag.lastAt, lang)}
                        </p>
                      </div>
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-200/70 text-amber-950 text-[11.5px] font-bold tabular-nums">
                        {flag.stampCount > 0 ? `${flag.stampCount}×` : ""}
                        {flag.stampCount > 0 && flag.redeemCount > 0 ? " · " : ""}
                        {flag.redeemCount > 0 ? `${flag.redeemCount} ${t.redeems}` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Filterable Recent Activity (amounts never truncated on mobile) */}
          <section className="bg-white rounded-[18px] border border-[#EAE4DC] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#F0ECE6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-[16px] font-bold text-[#1C1917]">{t.activityTitle}</h2>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={memberQuery}
                  onChange={(e) => setMemberQuery(e.target.value)}
                  placeholder={t.filterMemberPlaceholder}
                  className="h-[36px] px-3 rounded-[10px] border border-[#EAE4DC] bg-[#FBF8F4] text-[13px] min-w-[170px]"
                />
                <div className="inline-flex gap-1 p-0.5 rounded-[10px] bg-[#F4EFE8] border border-[#EAE4DC]">
                  {(
                    [
                      ["all", t.filterTypeAll],
                      ["stamp", t.filterTypeStamp],
                      ["redeem", t.filterTypeRedeem],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setEventFilter(k)}
                      className={`h-[30px] px-2.5 rounded-[8px] text-[12px] font-semibold cursor-pointer ${
                        eventFilter === k ? "bg-white text-[#1C1917] shadow-sm" : "text-[#57534E]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredRecent.length === 0 ? (
              <p className="px-5 py-8 text-center text-[13px] text-[#57534E]">{t.noActivity}</p>
            ) : (
              <ul className="divide-y divide-[#F4F1ED]">
                {filteredRecent.map((item) => {
                  const amtText =
                    item.kind === "redeem"
                      ? item.program === "points" && Math.abs(item.delta) > 0
                        ? `-${Math.abs(item.delta)} ${lang === "ar" ? "نقطة" : "pts"}`
                        : lang === "ar"
                        ? "صرف مكافأة"
                        : "Reward redeemed"
                      : item.program === "points"
                      ? `+${Math.max(1, Math.abs(item.delta || 1))} ${lang === "ar" ? "نقطة" : "pts"}`
                      : `+${Math.max(1, Math.abs(item.delta || 1))} ${lang === "ar" ? "ختم" : "stamp"}`;
                  return (
                    <li key={item.key}>
                      <Link
                        href={`/app/members/${item.memberId}`}
                        className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 hover:bg-[#FBF8F4]/80 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-[#1C1917]">{item.name}</p>
                          <p className="text-[12px] text-[#57534E]">
                            {item.staffLabel} · {ago(item.when, lang)}
                          </p>
                        </div>
                        <span
                          dir="ltr"
                          className={`shrink-0 px-2.5 py-1 rounded-full text-[12px] font-semibold tabular-nums whitespace-nowrap ${
                            item.kind === "redeem"
                              ? "bg-[#F3E7DF] text-[#A8532A]"
                              : "bg-[#F4EFE8] text-[#1C1917]"
                          }`}
                        >
                          {amtText}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* ============================ REVIEWS TAB ============================ */}
      {viewTab === "reviews" && (
        <section className="bg-white rounded-[18px] border border-[#EAE4DC] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="font-display text-[16px] font-bold text-[#1C1917]">
                <BidiText text={t.reviewsTitle} lang={lang} />
              </h2>
              <p className="text-[12px] text-[#57534E]">
                <BidiText text={t.reviewsSub} lang={lang} />
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-[12px] bg-[#F4EFE8] border border-[#EAE4DC] self-start shrink-0">
              {(
                [
                  { key: "all" as const, label: `${t.filterTypeAll} (${feedbackItems.length})` },
                  { key: "open" as const, label: `${t.filterOpen} (${unresolvedFeedbackCount})` },
                  {
                    key: "resolved" as const,
                    label: `${t.filterResolved} (${feedbackItems.length - unresolvedFeedbackCount})`,
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFeedbackFilter(item.key)}
                  className={`h-[32px] px-2.5 rounded-[8px] text-[12px] font-semibold cursor-pointer whitespace-nowrap ${
                    feedbackFilter === item.key ? "bg-white text-[#1C1917] shadow-sm" : "text-[#57534E]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {filteredFeedback.length === 0 ? (
            <p className="text-[13px] text-[#57534E] py-4">{t.reviewsEmpty}</p>
          ) : (
            <div className="space-y-2.5">
              {filteredFeedback.slice(0, 30).map((item) => {
                const waDigits = cleanWhatsappDigits(item.memberPhone || "");
                const waUrl = waDigits
                  ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
                      lang === "ar"
                        ? `أهلاً يا ${item.memberName}، أنا صاحب ${shopName || "المحل"}. وصلتنا ملاحظتك وبنعتذر عن أي تقصير.`
                        : `Hi ${item.memberName}, this is the owner of ${shopName || "the shop"}. We received your feedback and would love to make it right.`
                    )}`
                  : "";
                return (
                  <div
                    key={item.id}
                    className={`rounded-[14px] border p-3.5 space-y-2 ${
                      item.resolved ? "bg-[#FAF8F6] border-[#EAE4DC] opacity-80" : "bg-amber-50/70 border-amber-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-[#1C1917]">
                        {"★".repeat(item.rating)} {item.memberName}
                      </span>
                      <span className="text-[12px] text-[#57534E] tabular-nums">
                        {ago(item.createdAt, lang)}
                      </span>
                    </div>
                    {item.comment && <p className="text-[13px] text-[#1C1917]">{item.comment}</p>}
                    <div className="flex flex-wrap items-center gap-2">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center min-h-[36px] px-3 rounded-[10px] bg-[#1F7A4D] text-white text-[12px] font-semibold"
                        >
                          {t.whatsapp}
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={fbBusyId === item.id}
                        onClick={() => void toggleFeedbackResolved(item)}
                        className="inline-flex items-center min-h-[36px] px-3 rounded-[10px] bg-white border border-[#EAE4DC] text-[12px] font-semibold text-[#1C1917] cursor-pointer"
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
    </div>
  );
}
