"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n";

export function QrActions({
  joinUrl,
  pngDataUrl,
  fileName,
}: {
  joinUrl: string;
  pngDataUrl: string;
  fileName: string;
}) {
  const { lang } = useLanguage();
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked: the URL is printed under the code anyway.
    }
  }

  return (
    <div className="no-print flex flex-col sm:flex-row gap-2">
      <button
        type="button"
        onClick={() => void handleCopy()}
        className="flex-1 h-11 px-4 rounded-[12px] bg-white border border-[#EAE4DC] text-[14px] font-semibold text-[#1C1917] cursor-pointer"
      >
        {copied
          ? lang === "ar"
            ? "تم نسخ اللينك ✓"
            : "Link copied ✓"
          : lang === "ar"
          ? "انسخ اللينك"
          : "Copy link"}
      </button>
      <a
        href={pngDataUrl}
        download={fileName}
        className="flex-1 h-11 px-4 rounded-[12px] bg-[#A8532A] text-white text-[14px] font-semibold inline-flex items-center justify-center"
      >
        {lang === "ar" ? "نزّل الكود PNG" : "Download PNG"}
      </a>
    </div>
  );
}
