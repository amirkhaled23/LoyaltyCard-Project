"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n";

export function SettingsQuickLinks({ slug }: { slug: string }) {
  const { lang } = useLanguage();
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(slug);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 px-4 py-3 rounded-[14px] bg-white border border-[#EAE4DC]">
        <div>
          <p className="text-[12px] text-[#57534E]">
            {lang === "ar" ? "كود المحل (لدخول الموظفين)" : "Shop code (for staff login)"}
          </p>
          <code className="text-[14px] font-bold text-[#1C1917] font-mono" dir="ltr">
            {slug}
          </code>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="h-11 px-4 rounded-[10px] bg-[#FBF8F4] border border-[#EAE4DC] text-[13px] font-semibold text-[#1C1917] cursor-pointer"
        >
          {copied
            ? lang === "ar"
              ? "تم النسخ ✓"
              : "Copied ✓"
            : lang === "ar"
            ? "نسخ"
            : "Copy"}
        </button>
      </div>
    </div>
  );
}
