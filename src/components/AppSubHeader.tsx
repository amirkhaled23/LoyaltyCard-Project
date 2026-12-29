"use client";

import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/lib/i18n";

export function AppSubHeader({
  titleEn,
  titleAr,
  rightSlot,
}: {
  titleEn: string;
  titleAr: string;
  rightSlot?: React.ReactNode;
}) {
  const { lang } = useLanguage();

  return (
    <header className="no-print flex items-center justify-between gap-3 pb-4 border-b border-[#EAE4DC]">
      <div className="flex items-center gap-3">
        <Link
          prefetch={false}
          href="/app"
          className="h-9 px-3 inline-flex items-center rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
        >
          {lang === "ar" ? "← رجوع" : "← Back"}
        </Link>
        <h1 className="font-display text-[20px] font-bold text-[#1C1917]">
          {lang === "ar" ? titleAr : titleEn}
        </h1>
      </div>
      <div className="flex items-center gap-2">
        {rightSlot}
        <LanguageToggle />
      </div>
    </header>
  );
}
