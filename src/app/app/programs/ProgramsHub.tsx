"use client";

import { useState, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n";
import type {
  HappyHourConfig,
  SpinWheelConfig,
  VipTiersConfig,
} from "@/lib/shop-extras";
import { CardStudioTabs } from "./CardStudioTabs";
import { HappyHourCard } from "./HappyHourCard";
import { VipTiersCard } from "./VipTiersCard";
import { SpinWheelCard } from "./SpinWheelCard";

type BoostKey = "happy" | "vip" | "spin";

export function ProgramsHub({
  initialTab = "design",
  designNode,
  shop,
  unit,
  happyHour,
  vip,
  spinWheel,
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
  vip: VipTiersConfig;
  spinWheel: SpinWheelConfig;
}) {
  const { lang } = useLanguage();
  const ar = lang === "ar";
  const [tab, setTab] = useState<"design" | "boosts">(initialTab);
  const [openBoost, setOpenBoost] = useState<BoostKey | null>(() => {
    if (happyHour.enabled) return "happy";
    if (vip.enabled) return "vip";
    if (spinWheel.enabled) return "spin";
    return "happy";
  });

  function switchTab(next: "design" | "boosts") {
    setTab(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (next === "design") url.searchParams.delete("tab");
      else url.searchParams.set("tab", next);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  }

  const boosts: Array<{
    key: BoostKey;
    icon: string;
    title: string;
    sub: string;
    enabled: boolean;
    node: ReactNode;
  }> = [
    {
      key: "happy",
      icon: "⚡",
      title: ar ? "ساعات المضاعفة (Happy Hour 2×)" : "Happy Hour (2× Bonus)",
      sub: ar
        ? "ضعف الأختام أو النقاط تلقائيًا في أوقات محددة من اليوم"
        : "Automatically double earns during chosen Cairo hours",
      enabled: happyHour.enabled,
      node: <HappyHourCard shop={shop} initialHappyHour={happyHour} unit={unit} />,
    },
    {
      key: "vip",
      icon: "👑",
      title: ar ? "مستويات VIP التلقائية (فضي / ذهبي)" : "Automatic VIP Tiers",
      sub: ar
        ? "لون الكارت يتغير للفضي أو الذهبي مع ميزة خاصة وترقية تلقائية"
        : "Upgrades loyal customers to Silver or Gold card themes",
      enabled: vip.enabled,
      node: <VipTiersCard shop={shop} initialVip={vip} unit={unit} />,
    },
    {
      key: "spin",
      icon: "🎡",
      title: ar ? "عجلة الحظ الترحيبية (Spin-to-Win)" : "Spin-to-Win Welcome Bonus",
      sub: ar
        ? "أول ما العميل يسجل يلف العجلة مرة واحدة وياخد هدية فورية"
        : "One free welcome spin for new customers right after joining",
      enabled: spinWheel.enabled,
      node: <SpinWheelCard shop={shop} initialSpinWheel={spinWheel} unit={unit} />,
    },
  ];

  return (
    <div className="space-y-5">
      <CardStudioTabs active={tab} onSelect={switchTab} />

      {tab === "design" ? (
        designNode
      ) : (
        <div className="space-y-4">
          {/* Status Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {boosts.map((b) => {
              const expanded = openBoost === b.key;
              return (
                <button
                  key={b.key}
                  type="button"
                  onClick={() => setOpenBoost(expanded ? null : b.key)}
                  className={`text-start rounded-[16px] border p-4 transition-all cursor-pointer flex items-start justify-between gap-2 ${
                    expanded
                      ? "bg-white border-[#A8532A] ring-1 ring-[#A8532A]/25 shadow-sm"
                      : "bg-white border-[#EAE4DC] hover:border-[#C9B9A6]"
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[14px] font-bold text-[#1C1917] flex items-center gap-1.5">
                      <span aria-hidden="true">{b.icon}</span>
                      <span className="truncate">{b.title}</span>
                    </p>
                    <p className="text-[12px] text-[#57534E] leading-snug">{b.sub}</p>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      b.enabled
                        ? "bg-[#1F7A4D]/12 text-[#175B3A]"
                        : "bg-[#F3EFEA] text-[#57534E]"
                    }`}
                  >
                    {b.enabled ? (ar ? "مفعّل" : "On") : ar ? "متوقف" : "Off"}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Expandable Active Boost Editor */}
          {boosts.map((b) =>
            openBoost === b.key ? (
              <div key={b.key}>{b.node}</div>
            ) : null
          )}

          {!openBoost && (
            <div className="rounded-[16px] border border-dashed border-[#DFD8CE] bg-white/60 p-6 text-center text-[13.5px] text-[#57534E]">
              {ar
                ? "اضغط على أي ميزة فوق لتعديلها وتفعيلها."
                : "Select any boost above to configure it."}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
