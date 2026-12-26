"use client";

import { useLanguage } from "@/lib/i18n";

export function PrintButton() {
  const { lang } = useLanguage();

  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="h-9 px-4 rounded-[10px] bg-[#A8532A] hover:bg-[#934621] text-white text-[13px] font-semibold transition-colors cursor-pointer"
    >
      {lang === "ar" ? "اطبع" : "Print"}
    </button>
  );
}
