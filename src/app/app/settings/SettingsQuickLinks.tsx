"use client";

import { useState } from "react";
import Link from "next/link";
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
      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/app/settings/staff"
          className="h-12 px-4 rounded-[14px] bg-white border border-[#EAE4DC] text-[14px] font-semibold text-[#1C1917] flex items-center justify-center hover:border-[#A8532A]/40 transition-colors"
        >
          {lang === "ar" ? "إدارة الموظفين" : "Manage Staff"}
        </Link>
        <Link
          href="/app/billing"
          className="h-12 px-4 rounded-[14px] bg-white border border-[#EAE4DC] text-[14px] font-semibold text-[#A8532A] flex items-center justify-center hover:border-[#A8532A]/40 transition-colors"
        >
          {lang === "ar" ? "الاشتراك والفواتير" : "Billing"}
        </Link>
      </div>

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
          className="h-8 px-3 rounded-[9px] bg-[#FBF8F4] border border-[#EAE4DC] text-[12px] font-semibold text-[#1C1917] cursor-pointer"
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
