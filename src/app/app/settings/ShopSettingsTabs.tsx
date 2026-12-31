"use client";

import { useLanguage } from "@/lib/i18n";

export type SettingsTabKey = "general" | "branches" | "links" | "security";

export function ShopSettingsTabs({
  active,
  onSelect,
}: {
  active: SettingsTabKey;
  onSelect: (tab: SettingsTabKey) => void;
}) {
  const { lang } = useLanguage();
  const ar = lang === "ar";

  const tabs: Array<{ key: SettingsTabKey; label: string }> = [
    { key: "general", label: ar ? "بيانات المحل والإشعارات" : "Shop & alerts" },
    { key: "branches", label: ar ? "الفروع واللوكيشن" : "Branches & map" },
    { key: "links", label: ar ? "الروابط و Bio Link و QR" : "Links, Bio & QR" },
    { key: "security", label: ar ? "الأمان والباقة والحساب" : "Security & plan" },
  ];

  return (
    <div
      role="tablist"
      aria-label={ar ? "أقسام الإعدادات" : "Settings sections"}
      className="inline-flex flex-wrap gap-1.5 p-1 rounded-[14px] bg-[#EFEAE2] border border-[#E5DDD2]"
    >
      {tabs.map((item) => {
        const isActive = active === item.key;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(item.key)}
            className={`min-h-[40px] px-4 rounded-[10px] text-[13px] font-semibold inline-flex items-center transition-all whitespace-nowrap cursor-pointer ${
              isActive
                ? "bg-white text-[#1C1917] shadow-sm"
                : "text-[#57534E] hover:text-[#1C1917]"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
