"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguageToggle, useLanguage } from "@/lib/i18n";

export function AppSubHeader({
  titleEn,
  titleAr,
  rightSlot,
  backHref = "/app/analytics",
}: {
  titleEn: string;
  titleAr: string;
  rightSlot?: React.ReactNode;
  backHref?: string;
}) {
  const { lang } = useLanguage();
  const pathname = usePathname();
  // /app redirects to /app/analytics, so showing a Back button there reloads
  // the same screen. Hide it on the home view.
  const showBack = pathname !== "/app/analytics" && pathname !== "/app";

  return (
    <header className="no-print flex items-center justify-between gap-3 pb-4 border-b border-[#EAE4DC]">
      <div className="flex items-center gap-3 min-w-0">
        {showBack && (
          <Link
            prefetch={false}
            href={backHref}
            className="h-11 px-3.5 shrink-0 inline-flex items-center rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
          >
            {lang === "ar" ? "→ رجوع" : "← Back"}
          </Link>
        )}
        <h1 className="font-display text-[20px] font-bold text-[#1C1917] truncate">
          {lang === "ar" ? titleAr : titleEn}
        </h1>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {rightSlot}
        <LanguageToggle />
      </div>
    </header>
  );
}
