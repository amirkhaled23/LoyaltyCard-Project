"use client";

import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { LogoutButton } from "@/components/LogoutButton";
import { CopyNumbersButton } from "@/app/app/CopyNumbersButton";
import type { ShopSubscriptionState } from "@/lib/billing";

interface LapsedMember {
  id: string;
  name: string;
  phone: string;
  last_visit_at: string | null;
  created_at?: string | null;
}

interface DailyVisit {
  weekday: number;
  count: number;
}

const AR_WEEKDAYS = [
  "الأحد",
  "الاتنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];
const EN_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function weekdayLabel(weekday: number, lang: "ar" | "en"): string {
  const index = ((weekday % 7) + 7) % 7;
  return lang === "ar" ? AR_WEEKDAYS[index] : EN_WEEKDAYS[index];
}

interface DashboardClientProps {
  shopName: string;
  shopSlug: string;
  subscription: ShopSubscriptionState;
  totalMembers: number;
  visitsToday: number;
  lapsed: LapsedMember[];
  weeklyVisits: DailyVisit[];
  now: number;
}

const copy = {
  en: {
    members: "Members",
    messages: "Messages",
    numbers: "Numbers",
    insights: "Insights",
    billing: "Billing",
    printQr: "Print QR",
    settings: "Settings",
    staffPage: "Staff Page",
    trialChip: (days: number) =>
      `Trial — ${days} day${days === 1 ? "" : "s"} left · Choose a plan`,
    activeChip: (date: string) => `Paid until ${date}`,
    expiredChip: "Trial / Plan expired — Renew",
    totalMembers: "Total Members",
    visitsToday: "Visits Today",
    absent21: "Absent 21+ Days",
    noMembers:
      "No members yet. Print your counter QR code and your first customer will join automatically.",
    absentTitle: "Absent for 21+ days",
    weeklyTitle: "Last 7 days activity",
    allGood: "All good! Every customer visited within the last 21 days.",
    lastVisit: (days: number) => `Last visit ${days} days ago`,
    neverVisited: "Joined 21+ days ago (no visits yet)",
  },
  ar: {
    members: "الأعضاء",
    messages: "الرسائل",
    numbers: "الأرقام",
    insights: "تحليلات",
    billing: "الاشتراك",
    printQr: "اطبع الكود",
    settings: "الإعدادات",
    staffPage: "صفحة الموظف",
    trialChip: (days: number) =>
      days === 1
        ? "تجربة — فاضل يوم واحد · اختار باقة"
        : `تجربة — فاضل ${days} أيام · اختار باقة`,
    activeChip: (date: string) => `مدفوع لحد ${date}`,
    expiredChip: "الاشتراك انتهى — جدّد الآن",
    totalMembers: "الأعضاء",
    visitsToday: "زيارات النهاردة",
    absent21: "غايبين ٢١ يوم",
    noMembers:
      "لسه مفيش أعضاء. اطبع الكود وحطه على الكاونتر، وأول زبون هيسجّل لوحده.",
    absentTitle: "غايبين من ٢١ يوم",
    weeklyTitle: "نشاط آخر ٧ أيام",
    allGood: "تمام. كل زباينك بقالهم أقل من ٢١ يوم.",
    lastVisit: (days: number) => `آخر زيارة من ${days} يوم`,
    neverVisited: "مسجل من أكثر من ٢١ يوم (بدون زيارات)",
  },
} as const;

export function DashboardClient({
  shopName,
  shopSlug,
  subscription,
  totalMembers,
  visitsToday,
  lapsed,
  weeklyVisits,
  now,
}: DashboardClientProps) {
  const { lang } = useLanguage();
  const t = copy[lang];
  const maxWeekly = Math.max(1, ...weeklyVisits.map((d) => d.count));

  const subChipText =
    subscription.status === "active" && subscription.paidUntil
      ? t.activeChip(
          new Date(subscription.paidUntil).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
          })
        )
      : subscription.isExpired
      ? t.expiredChip
      : t.trialChip(subscription.trialDaysLeft);

  const subChipClass =
    subscription.status === "active"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : subscription.isExpired
      ? "bg-red-50 text-[#C0362C] border-red-200"
      : "bg-amber-50 text-amber-900 border-amber-200";

  return (
    <main className="min-h-dvh bg-[#FBF8F4] px-5 py-6 md:px-8 max-w-5xl mx-auto space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EAE4DC]">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-[24px] font-bold text-[#1C1917]">
            {shopName}
          </h1>
          <Link
            prefetch={false}
            href={
              subscription.isExpired || subscription.status === "trialing"
                ? "/pay"
                : "/app/billing"
            }
            className={`px-3 py-1 rounded-full text-[12px] font-semibold border transition-opacity hover:opacity-85 ${subChipClass}`}
          >
            {subChipText}
          </Link>
        </div>
        <nav className="flex flex-wrap items-center gap-2 text-[14px] font-medium">
          <Link
            prefetch={false}
            href="/app/members"
            className="h-10 px-3.5 inline-flex items-center rounded-[12px] text-[#57534E] hover:text-[#1C1917] hover:bg-white transition-colors"
          >
            {t.members}
          </Link>
          <Link
            prefetch={false}
            href="/app/messages"
            className="h-10 px-3.5 inline-flex items-center rounded-[12px] text-[#57534E] hover:text-[#1C1917] hover:bg-white transition-colors"
          >
            {t.messages}
          </Link>
          <Link
            prefetch={false}
            href="/app/numbers"
            className="h-10 px-3.5 inline-flex items-center rounded-[12px] text-[#57534E] hover:text-[#1C1917] hover:bg-white transition-colors"
          >
            {t.numbers}
          </Link>
          <Link
            prefetch={false}
            href="/app/analytics"
            className="h-10 px-3.5 inline-flex items-center rounded-[12px] text-[#57534E] hover:text-[#1C1917] hover:bg-white transition-colors"
          >
            {t.insights}
          </Link>
          <Link
            prefetch={false}
            href="/app/billing"
            className="h-10 px-3.5 inline-flex items-center rounded-[12px] text-[#57534E] hover:text-[#1C1917] hover:bg-white transition-colors"
          >
            {t.billing}
          </Link>
          <Link
            prefetch={false}
            href="/app/qr"
            className="h-10 px-3.5 inline-flex items-center rounded-[12px] text-[#57534E] hover:text-[#1C1917] hover:bg-white transition-colors"
          >
            {t.printQr}
          </Link>
          <Link
            prefetch={false}
            href="/app/settings"
            className="h-10 px-3.5 inline-flex items-center rounded-[12px] text-[#57534E] hover:text-[#1C1917] hover:bg-white transition-colors"
          >
            {t.settings}
          </Link>
          <Link
            prefetch={false}
            href={`/s/${shopSlug}`}
            className="h-10 px-4 inline-flex items-center rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white font-semibold shadow-[0_2px_8px_rgba(168,83,42,0.22)] transition-colors"
          >
            {t.staffPage}
          </Link>
          <LanguageToggle />
          <LogoutButton />
        </nav>
      </header>

      {/* Stat tiles */}
      <section className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-[20px] p-5 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <p className="font-display text-[30px] font-bold tabular-nums text-[#1C1917]">
            {totalMembers}
          </p>
          <p className="text-[13px] font-medium text-[#57534E] mt-0.5">
            {t.totalMembers}
          </p>
        </div>
        <div className="bg-white rounded-[20px] p-5 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <p className="font-display text-[30px] font-bold tabular-nums text-[#A8532A]">
            {visitsToday}
          </p>
          <p className="text-[13px] font-medium text-[#57534E] mt-0.5">
            {t.visitsToday}
          </p>
        </div>
        <div className="bg-white rounded-[20px] p-5 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <p className="font-display text-[30px] font-bold tabular-nums text-[#B08A3E]">
            {lapsed.length}
          </p>
          <p className="text-[13px] font-medium text-[#57534E] mt-0.5">
            {t.absent21}
          </p>
        </div>
      </section>

      {/* 7-Day Activity Chart */}
      <section className="bg-white rounded-[20px] p-5 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <h2 className="font-display text-[15px] font-semibold text-[#1C1917] mb-4">
          {t.weeklyTitle}
        </h2>
        <div className="grid grid-cols-7 gap-2 items-end h-28">
          {weeklyVisits.map((day) => {
            const pct = Math.max(8, Math.round((day.count / maxWeekly) * 100));
            return (
              <div
                key={`${day.weekday}-${day.count}`}
                className="flex flex-col items-center justify-end h-full gap-1.5"
              >
                <span className="text-[11px] font-semibold text-[#57534E] tabular-nums">
                  {day.count}
                </span>
                <div className="w-full max-w-[32px] flex-1 flex items-end">
                  <div
                    className="w-full rounded-t-[8px] bg-[#A8532A]/85 transition-all"
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="text-[11px] text-[#57534E]">
                  {weekdayLabel(day.weekday, lang)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {totalMembers === 0 ? (
        <section className="bg-white rounded-[22px] p-7 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.04)] space-y-4">
          <p className="text-[16px] text-[#57534E]">{t.noMembers}</p>
          <Link
            prefetch={false}
            href="/app/qr"
            className="inline-flex items-center justify-center h-[52px] px-6 rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[16px] font-semibold transition-colors"
          >
            {t.printQr}
          </Link>
        </section>
      ) : (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[18px] font-semibold text-[#1C1917]">
              {t.absentTitle}
            </h2>
            {lapsed.length > 0 && (
              <CopyNumbersButton numbers={lapsed.map((m) => m.phone)} />
            )}
          </div>

          {lapsed.length === 0 ? (
            <div className="bg-white rounded-[20px] p-5 border border-[#EAE4DC]">
              <p className="text-[15px] text-[#57534E]">{t.allGood}</p>
            </div>
          ) : (
            <div className="bg-white rounded-[20px] border border-[#EAE4DC] divide-y divide-[#EAE4DC] overflow-hidden shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
              {lapsed.map((m) => {
                const refDate = m.last_visit_at ?? m.created_at;
                const days = refDate
                  ? Math.floor(
                      (now - new Date(refDate).getTime()) /
                        (24 * 60 * 60 * 1000)
                    )
                  : null;
                return (
                  <div
                    key={m.id}
                    className="p-4 flex items-center justify-between border-l-4 border-[#B08A3E]"
                  >
                    <div>
                      <p className="text-[16px] font-medium text-[#1C1917]">
                        {m.name}
                      </p>
                      <p className="text-[13px] text-[#57534E]">
                        {m.last_visit_at && days !== null
                          ? t.lastVisit(days)
                          : t.neverVisited}
                      </p>
                    </div>
                    <span
                      className="text-[13px] text-[#57534E] tabular-nums"
                      dir="ltr"
                    >
                      {m.phone}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
