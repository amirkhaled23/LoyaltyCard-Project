"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n";

export type CardStudioTab = "design" | "wallet" | "boosts";

export function CardStudioTabs({
  active,
  onSelect,
}: {
  active: CardStudioTab;
  onSelect?: (tab: "design" | "boosts") => void;
}) {
  const { lang } = useLanguage();
  const ar = lang === "ar";

  const items: Array<{
    key: CardStudioTab;
    href: string;
    label: string;
  }> = [
    { key: "design", href: "/app/programs?tab=design", label: ar ? "تصميم الكارت" : "Card design" },
    { key: "wallet", href: "/app/wallet", label: ar ? "شكل المحفظة" : "Wallet pass" },
    { key: "boosts", href: "/app/programs?tab=boosts", label: ar ? "مميزات التحفيز" : "Rewards & boosts" },
  ];

  return (
    <div
      role="tablist"
      aria-label={ar ? "أقسام الكارت والمكافآت" : "Card & rewards sections"}
      className="inline-flex flex-wrap gap-1.5 p-1 rounded-[14px] bg-[#EFEAE2] border border-[#E5DDD2]"
    >
      {items.map((item) => {
        const isActive = active === item.key;
        const cls = `min-h-[40px] px-4 rounded-[10px] text-[13.5px] font-semibold inline-flex items-center transition-all whitespace-nowrap cursor-pointer ${
          isActive
            ? "bg-white text-[#1C1917] shadow-sm"
            : "text-[#57534E] hover:text-[#1C1917]"
        }`;
        if (onSelect && (item.key === "design" || item.key === "boosts")) {
          const targetTab = item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelect(targetTab)}
              className={cls}
            >
              {item.label}
            </button>
          );
        }
        return (
          <Link
            key={item.key}
            href={item.href}
            role="tab"
            aria-selected={isActive}
            className={cls}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
