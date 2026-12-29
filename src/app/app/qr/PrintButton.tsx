"use client";

import { useLanguage } from "@/lib/i18n";

export function PrintButton() {
  const { lang } = useLanguage();
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="min-h-[44px] px-4 rounded-[10px] bg-[#A8532A] hover:bg-[#934621] text-white text-[13px] font-semibold transition-colors cursor-pointer"
    >
      {lang === "ar" ? "طباعة" : "Print"}
    </button>
  );
}
