"use client";

import { useState, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n";

export type MarketingTab = "push" | "auto" | "whatsapp";

export function MessagesHub({
  dueCount = 0,
  pushNode,
  autoNode,
  whatsappNode,
}: {
  dueCount?: number;
  pushNode: ReactNode;
  autoNode: ReactNode;
  whatsappNode: ReactNode;
}) {
  const { lang } = useLanguage();
  const ar = lang === "ar";
  const [tab, setTab] = useState<MarketingTab>("push");

  const tabs: Array<{ key: MarketingTab; label: string; badge?: number }> = [
    { key: "push", label: ar ? "إشعارات المحفظة" : "Wallet push" },
    {
      key: "auto",
      label: ar ? "رسائل أوتوماتيك" : "Automations",
      badge: dueCount > 0 ? dueCount : undefined,
    },
    { key: "whatsapp", label: ar ? "واتساب مباشر" : "WhatsApp" },
  ];

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label={ar ? "أقسام التسويق والرسائل" : "Marketing sections"}
        className="inline-flex flex-wrap gap-1.5 p-1 rounded-[14px] bg-[#EFEAE2] border border-[#E5DDD2]"
      >
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.key)}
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

      {tab === "push" && <div className="space-y-5">{pushNode}</div>}
      {tab === "auto" && <div className="space-y-5">{autoNode}</div>}
      {tab === "whatsapp" && <div className="space-y-5">{whatsappNode}</div>}
    </div>
  );
}
