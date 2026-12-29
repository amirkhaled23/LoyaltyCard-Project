"use client";

import Link from "next/link";
import { useState } from "react";
import { useLanguage } from "@/lib/i18n";

/** One line in a stat's detail list: who, their number, and when it happened. */
export interface NumberRow {
  key: string;
  name: string;
  phone: string | null;
  stamps: number;
  when: string | null;
}

export interface RangeStat {
  count: number;
  prev: number;
}

type TabKey = "visits" | "redeem" | "new" | "one" | "lapsed" | "back";

/** Egyptian numbers come in as 2010… or 010…; show the one people dial. */
function formatPhone(phone: string | null | undefined): string {
  const raw = (phone || "").replace(/[^\d]/g, "");
  if (!raw) return "";
  if (raw.startsWith("20") && raw.length === 12) return `0${raw.slice(2)}`;
  if (raw.startsWith("0020")) return `0${raw.slice(4)}`;
  return raw;
}

function formatWhen(iso: string, ar: boolean): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(ar ? "ar-EG-u-nu-latn" : "en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function NumbersClient({
  rangeDays,
  rangeOptions,
  visits,
  redeems,
  newMembers,
  oneAwayCount,
  cameBackCount,
  lists,
}: {
  rangeDays: number;
  rangeOptions: number[];
  visits: RangeStat;
  redeems: RangeStat;
  newMembers: RangeStat;
  oneAwayCount: number;
  cameBackCount: number;
  lists: Record<TabKey, NumberRow[]>;
}) {
  const { lang } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabKey>("visits");

  const ar = lang === "ar";

  const cards: {
    key: TabKey;
    count: number;
    label: string;
    hint: string;
    stat?: RangeStat;
  }[] = [
    {
      key: "visits",
      count: visits.count,
      label: ar ? "زيارات (أختام)" : "Visits (stamps)",
      hint: ar ? "كل ختم في الفترة" : "Every stamp in the range",
      stat: visits,
    },
    {
      key: "redeem",
      count: redeems.count,
      label: ar ? "مكافآت اتصرفت" : "Rewards redeemed",
      hint: ar ? "مين صرف مكافأته وامتى" : "Who redeemed, and when",
      stat: redeems,
    },
    {
      key: "new",
      count: newMembers.count,
      label: ar ? "أعضاء جدد" : "New members",
      hint: ar ? "مين انضم في الفترة" : "Who joined in the range",
      stat: newMembers,
    },
    {
      key: "one",
      count: oneAwayCount,
      label: ar ? "فاضلهم ختم واحد" : "1 stamp from reward",
      hint: ar ? "قرّبوا من المكافأة" : "Closest to a reward",
    },
    {
      key: "back",
      count: cameBackCount,
      label: ar ? "رجعوا بعد رسالة" : "Came back",
      hint: ar ? "وصلهم تنبيه ورجعوا تاني" : "Nudged, then came back",
    },
  ];

  const activeCard = cards.find((c) => c.key === activeTab);
  const current = lists[activeTab];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] text-[#57534E]">
          {ar ? "الفترة:" : "Range:"}
        </span>
        {rangeOptions.map((option) => (
          <Link
            key={option}
            href={`/app/numbers?days=${option}`}
            className={`h-9 px-3.5 inline-flex items-center rounded-[10px] text-[13px] font-semibold border transition-colors ${
              option === rangeDays
                ? "bg-[#A8532A] text-white border-[#A8532A]"
                : "bg-white text-[#1C1917] border-[#EAE4DC]"
            }`}
          >
            {ar ? `${option} يوم` : `${option} days`}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {cards.map((c) => {
          const selected = activeTab === c.key;
          return (
            <button
              key={c.key}
              type="button"
              aria-pressed={selected}
              onClick={() => setActiveTab(c.key)}
              className={`text-start bg-white rounded-[18px] p-4 border cursor-pointer transition-colors ${
                selected
                  ? "border-[#A8532A] ring-1 ring-[#A8532A]"
                  : "border-[#EAE4DC] hover:border-[#A8532A]/40"
              }`}
            >
              <p className="font-display text-[26px] font-bold tabular-nums text-[#1C1917]">
                {c.count}
              </p>
              <p className="text-[13px] text-[#57534E]">{c.label}</p>
              {c.stat ? (
                <p className="mt-1.5">
                  <Delta stat={c.stat} ar={ar} />
                </p>
              ) : (
                <p className="mt-1.5 text-[12px] text-[#57534E]">
                  {ar ? "دلوقتي" : "Right now"}
                </p>
              )}
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-[20px] border border-[#EAE4DC] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#EAE4DC] flex items-baseline justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-[#1C1917]">
              {activeCard?.label}
            </p>
            <p className="text-[12px] text-[#57534E]">{activeCard?.hint}</p>
          </div>
          <span className="shrink-0 text-[12px] text-[#57534E] tabular-nums">
            {ar ? `آخر ${rangeDays} يوم` : `last ${rangeDays} days`}
          </span>
        </div>

        {current.length === 0 ? (
          <p className="p-5 text-[15px] text-[#57534E]">
            {ar ? "مفيش حاجة في القائمة دي في الفترة." : "Nothing in this list for the range."}
          </p>
        ) : (
          <div className="divide-y divide-[#EAE4DC]">
            {current.map((row) => {
              const phone = formatPhone(row.phone);
              const name = row.name.trim();
              return (
                <div
                  key={row.key}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-[#1C1917] truncate">
                      {name || (ar ? "بدون اسم" : "No name")}
                    </p>
                    {row.when && (
                      <p className="text-[12px] text-[#57534E] tabular-nums">
                        {formatWhen(row.when, ar)}
                      </p>
                    )}
                  </div>
                  <span
                    dir="ltr"
                    className="shrink-0 text-[13px] text-[#57534E] tabular-nums"
                  >
                    {phone || (ar ? "بدون رقم" : "No number")}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Delta({ stat, ar }: { stat: RangeStat; ar: boolean }) {
  const { count, prev } = stat;

  if (prev === 0 && count === 0) {
    return (
      <span className="text-[12px] text-[#57534E]">
        {ar ? "مفيش حركة في الفترتين" : "No activity in either period"}
      </span>
    );
  }

  if (prev === 0) {
    return (
      <span className="text-[12px] font-semibold text-emerald-700">
        {ar ? `${count} جديد` : `+${count} new`}
      </span>
    );
  }

  const diff = count - prev;
  const pct = Math.round((Math.abs(diff) / prev) * 100);
  const tone =
    diff > 0 ? "text-emerald-700" : diff < 0 ? "text-[#C0362C]" : "text-[#57534E]";
  const arrow = diff > 0 ? "▲" : diff < 0 ? "▼" : "=";

  return (
    <span className={`text-[12px] font-semibold ${tone}`}>
      {arrow} {pct}%{" "}
      <span className="font-normal text-[#57534E]">
        {ar ? "عن الفترة اللي فاتت" : "vs previous"}
      </span>
    </span>
  );
}
