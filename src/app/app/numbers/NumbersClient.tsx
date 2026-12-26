"use client";

import Link from "next/link";
import { useState } from "react";
import { useLanguage } from "@/lib/i18n";

export interface NumberMember {
  id: string;
  name: string;
  phone: string;
  stamps: number;
}

export interface RangeStat {
  count: number;
  prev: number;
}

type TabKey = "visits" | "new" | "one" | "lapsed";

export function NumbersClient({
  rangeDays,
  rangeOptions,
  visits,
  redeems,
  newMembers,
  oneAwayCount,
  lists,
}: {
  rangeDays: number;
  rangeOptions: number[];
  visits: RangeStat;
  redeems: RangeStat;
  newMembers: RangeStat;
  oneAwayCount: number;
  lists: Record<TabKey, NumberMember[]>;
}) {
  const { lang } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabKey>("visits");

  const ar = lang === "ar";

  const cards: {
    key: TabKey | "redeem";
    count: number;
    label: string;
    stat?: RangeStat;
  }[] = [
    {
      key: "visits",
      count: visits.count,
      label: ar ? "زيارات (أختام)" : "Visits (stamps)",
      stat: visits,
    },
    {
      key: "redeem",
      count: redeems.count,
      label: ar ? "مكافآت اتصرفت" : "Rewards redeemed",
      stat: redeems,
    },
    {
      key: "new",
      count: newMembers.count,
      label: ar ? "أعضاء جدد" : "New members",
      stat: newMembers,
    },
    {
      key: "one",
      count: oneAwayCount,
      label: ar ? "فاضلهم ختم واحد" : "1 stamp from reward",
    },
  ];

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

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {cards.map((c) => {
          const selectable = c.key !== "redeem";
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => selectable && setActiveTab(c.key as TabKey)}
              className={`text-start bg-white rounded-[18px] p-4 border transition-colors ${
                selectable ? "cursor-pointer" : "cursor-default"
              } ${
                activeTab === c.key
                  ? "border-[#A8532A] ring-1 ring-[#A8532A]"
                  : "border-[#EAE4DC]"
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

      <div className="bg-white rounded-[20px] border border-[#EAE4DC] divide-y divide-[#EAE4DC] overflow-hidden">
        {current.length === 0 ? (
          <p className="p-5 text-[15px] text-[#57534E]">
            {ar ? "مفيش أعضاء في القائمة دي." : "No members in this list."}
          </p>
        ) : (
          current.map((m) => (
            <div key={m.id} className="p-4 flex items-center justify-between">
              <span className="text-[15px] font-medium text-[#1C1917]">
                {m.name}
              </span>
              <span className="text-[13px] text-[#57534E] tabular-nums" dir="ltr">
                {m.phone.startsWith("20") && m.phone.length === 12
                  ? `0${m.phone.slice(2)}`
                  : m.phone}
              </span>
            </div>
          ))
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
