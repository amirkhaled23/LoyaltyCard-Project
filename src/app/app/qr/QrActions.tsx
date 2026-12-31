"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n";

export function QrActions({
  joinUrl,
  staffUrl,
  bioUrl,
  shopName,
  pngUrl,
  fileName,
}: {
  joinUrl: string;
  staffUrl: string;
  bioUrl?: string;
  shopName: string;
  pngUrl: string;
  fileName: string;
}) {
  const { lang } = useLanguage();
  const [copiedJoin, setCopiedJoin] = useState(false);
  const [copiedStaff, setCopiedStaff] = useState(false);
  const [copiedBio, setCopiedBio] = useState(false);
  const [shared, setShared] = useState(false);

  async function copyText(text: string, onDone: (v: boolean) => void) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard blocked: the URL is printed under the code anyway.
    }
    onDone(true);
    setTimeout(() => onDone(false), 1800);
  }

  async function handleShare() {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: lang === "ar" ? `${shopName} — كارت الولاء` : `${shopName} — Loyalty Card`,
          text:
            lang === "ar"
              ? `انضم لكارت الولاء الرقمي بتاع ${shopName}:`
              : `Join ${shopName}'s digital loyalty card:`,
          url: joinUrl,
        });
        setShared(true);
        setTimeout(() => setShared(false), 1800);
        return;
      } catch {
        return;
      }
    }
    await copyText(joinUrl, setCopiedJoin);
  }

  return (
    <div className="no-print space-y-2.5">
      <div className="flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={() => void copyText(joinUrl, setCopiedJoin)}
          className="w-full sm:flex-1 min-h-[44px] px-4 rounded-[12px] bg-white border border-[#EAE4DC] text-[14px] font-semibold text-[#1C1917] cursor-pointer hover:bg-[#FBF8F4] transition-colors inline-flex items-center justify-center"
        >
          {copiedJoin
            ? lang === "ar"
              ? "تم نسخ الرابط ✓"
              : "Join link copied ✓"
            : lang === "ar"
            ? "نسخ رابط التسجيل"
            : "Copy join link"}
        </button>
        <button
          type="button"
          onClick={() => void handleShare()}
          className="w-full sm:flex-1 min-h-[44px] px-4 rounded-[12px] bg-white border border-[#EAE4DC] text-[14px] font-semibold text-[#1C1917] cursor-pointer hover:bg-[#FBF8F4] transition-colors inline-flex items-center justify-center"
        >
          {shared
            ? lang === "ar"
              ? "تمت المشاركة ✓"
              : "Shared ✓"
            : lang === "ar"
            ? "مشاركة الرابط"
            : "Share join link"}
        </button>
        <a
          href={pngUrl}
          download={fileName}
          className="w-full sm:flex-1 min-h-[44px] px-4 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[14px] font-semibold inline-flex items-center justify-center transition-colors"
        >
          {lang === "ar" ? "تحميل PNG" : "Download PNG"}
        </a>
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-[12px] bg-white border border-[#EAE4DC]">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-[#57534E]">
            {lang === "ar" ? "رابط شاشة الكاشير" : "Staff counter link"}
          </p>
          <p className="text-[12.5px] font-mono text-[#1C1917] truncate" dir="ltr">
            {staffUrl}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void copyText(staffUrl, setCopiedStaff)}
          className="min-h-[44px] px-3.5 rounded-[10px] bg-[#FBF8F4] border border-[#EAE4DC] text-[13px] font-semibold text-[#1C1917] shrink-0 cursor-pointer hover:bg-[#EFECE7] transition-colors"
        >
          {copiedStaff
            ? lang === "ar"
              ? "تم النسخ ✓"
              : "Copied ✓"
            : lang === "ar"
            ? "نسخ الرابط"
            : "Copy staff link"}
        </button>
      </div>
      {bioUrl && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-[12px] bg-[#FFF8F3] border border-[#A8532A]/25">
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-[#934621]">
              {lang === "ar"
                ? "رابط صفحة الـ Bio Link للإنستجرام"
                : "Instagram Bio Link page"}
            </p>
            <p className="text-[12.5px] font-mono text-[#1C1917] truncate" dir="ltr">
              {bioUrl}
            </p>
          </div>
          <div className="flex gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void copyText(bioUrl, setCopiedBio)}
              className="min-h-[40px] px-3 rounded-[10px] bg-white border border-[#EAE4DC] text-[12.5px] font-semibold text-[#1C1917] cursor-pointer hover:bg-[#FBF8F4]"
            >
              {copiedBio
                ? lang === "ar"
                  ? "اتنسخ ✓"
                  : "Copied ✓"
                : lang === "ar"
                  ? "نسخ"
                  : "Copy"}
            </button>
            <a
              href={bioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3 rounded-[10px] bg-[#A8532A] text-white text-[12.5px] font-semibold inline-flex items-center"
            >
              {lang === "ar" ? "معاينة" : "Open"}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
