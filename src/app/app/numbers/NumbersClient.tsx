"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n";

interface NumberMember {
  id: string;
  name: string;
  phone: string;
  stamps: number;
}

export function NumbersClient({
  visitsWeek,
  newWeek,
  oneAway,
  lapsed,
}: {
  visitsWeek: NumberMember[];
  newWeek: NumberMember[];
  oneAway: NumberMember[];
  lapsed: NumberMember[];
}) {
  const { lang } = useLanguage();
  const [activeTab, setActiveTab] = useState<"visits" | "new" | "one" | "lapsed">("visits");

  const cards = [
    {
      key: "visits" as const,
      count: visitsWeek.length,
      label: lang === "ar" ? "زيارات الأسبوع" : "Visits this week",
      list: visitsWeek,
    },
    {
      key: "new" as const,
      count: newWeek.length,
      label: lang === "ar" ? "أعضاء جدد الأسبوع" : "New members this week",
      list: newWeek,
    },
    {
      key: "one" as const,
      count: oneAway.length,
      label: lang === "ar" ? "فاضلهم ختم واحد" : "1 stamp from reward",
      list: oneAway,
    },
    {
      key: "lapsed" as const,
      count: lapsed.length,
      label: lang === "ar" ? "غايبين ٢١ يوم" : "Absent 21+ days",
      list: lapsed,
    },
  ];

  const current = cards.find((c) => c.key === activeTab)!;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {cards.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setActiveTab(c.key)}
            className={`text-start bg-white rounded-[18px] p-4 border transition-colors cursor-pointer ${
              activeTab === c.key
                ? "border-[#A8532A] ring-1 ring-[#A8532A]"
                : "border-[#EAE4DC]"
            }`}
          >
            <p className="font-display text-[26px] font-bold tabular-nums text-[#1C1917]">
              {c.count}
            </p>
            <p className="text-[13px] text-[#57534E]">{c.label}</p>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-[20px] border border-[#EAE4DC] divide-y divide-[#EAE4DC] overflow-hidden">
        {current.list.length === 0 ? (
          <p className="p-5 text-[15px] text-[#57534E]">
            {lang === "ar" ? "مفيش أعضاء في القائمة دي." : "No members in this list."}
          </p>
        ) : (
          current.list.map((m) => (
            <div key={m.id} className="p-4 flex items-center justify-between">
              <span className="text-[15px] font-medium text-[#1C1917]">{m.name}</span>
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
