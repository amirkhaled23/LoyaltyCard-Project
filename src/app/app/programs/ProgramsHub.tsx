"use client";

import { useState, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n";
import type { HappyHourConfig } from "@/lib/shop-extras";
import { CardStudioTabs } from "./CardStudioTabs";
import { HappyHourCard } from "./HappyHourCard";

export function ProgramsHub({
  initialTab = "design",
  designNode,
  shop,
  unit,
  happyHour,
}: {
  initialTab?: "design" | "boosts";
  designNode: ReactNode;
  shop: {
    id: string;
    name: string;
    slug: string;
    brand_color: string;
    logo_url: string | null;
    reward_target: number;
    reward_label: string;
  };
  unit: "stamps" | "points";
  happyHour: HappyHourConfig;
}) {
  const { lang } = useLanguage();
  const ar = lang === "ar";
  const [tab, setTab] = useState<"design" | "boosts">(initialTab);

  function switchTab(next: "design" | "boosts") {
    setTab(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (next === "design") url.searchParams.delete("tab");
      else url.searchParams.set("tab", next);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  }

  return (
    <div className="space-y-5">
      <CardStudioTabs active={tab} onSelect={switchTab} />

      {tab === "design" ? (
        designNode
      ) : (
        <div className="space-y-4">
          <div className="rounded-[16px] border border-[#EAE4DC] bg-white p-4 flex items-center justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <p className="text-[14px] font-bold text-[#1C1917]">
                {ar ? "ساعات المضاعفة (Happy Hour 2×)" : "Happy Hour (2× Bonus)"}
              </p>
              <p className="text-[12px] text-[#57534E] leading-snug">
                {ar
                  ? "ضعف الأختام أو النقاط تلقائيًا في أوقات محددة من اليوم"
                  : "Automatically double earns during chosen Cairo hours"}
              </p>
            </div>
            <span
              className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                happyHour.enabled
                  ? "bg-[#1F7A4D]/12 text-[#175B3A]"
                  : "bg-[#F3EFEA] text-[#57534E]"
              }`}
            >
              {happyHour.enabled ? (ar ? "مفعّل" : "On") : ar ? "متوقف" : "Off"}
            </span>
          </div>

          <HappyHourCard shop={shop} initialHappyHour={happyHour} unit={unit} />
        </div>
      )}
    </div>
  );
}
