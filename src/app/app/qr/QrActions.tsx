"use client";

import { useState } from "react";

/** English only: this page is a printed counter sheet, not dashboard copy. */
export function QrActions({
  joinUrl,
  staffUrl,
  shopName,
  pngDataUrl,
  fileName,
}: {
  joinUrl: string;
  staffUrl: string;
  shopName: string;
  pngDataUrl: string;
  fileName: string;
}) {
  const [copiedJoin, setCopiedJoin] = useState(false);
  const [copiedStaff, setCopiedStaff] = useState(false);
  const [shared, setShared] = useState(false);

  async function copyText(text: string, onDone: (v: boolean) => void) {
    try {
      await navigator.clipboard.writeText(text);
      onDone(true);
      setTimeout(() => onDone(false), 1800);
    } catch {
      // Clipboard blocked: the URL is printed under the code anyway.
    }
  }

  async function handleShare() {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${shopName} — Loyalty Card`,
          text: `Join ${shopName}'s digital loyalty card:`,
          url: joinUrl,
        });
        setShared(true);
        setTimeout(() => setShared(false), 1800);
        return;
      } catch {
        // User cancelled or share failed; leave silently.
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
          className="flex-1 h-11 px-4 rounded-[12px] bg-white border border-[#EAE4DC] text-[14px] font-semibold text-[#1C1917] cursor-pointer hover:bg-[#FBF8F4] transition-colors"
        >
          {copiedJoin ? "Join link copied ✓" : "Copy join link"}
        </button>
        <button
          type="button"
          onClick={() => void handleShare()}
          className="flex-1 h-11 px-4 rounded-[12px] bg-white border border-[#EAE4DC] text-[14px] font-semibold text-[#1C1917] cursor-pointer hover:bg-[#FBF8F4] transition-colors"
        >
          {shared ? "Shared ✓" : "Share join link"}
        </button>
        <a
          href={pngDataUrl}
          download={fileName}
          className="flex-1 h-11 px-4 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[14px] font-semibold inline-flex items-center justify-center transition-colors"
        >
          Download PNG
        </a>
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-[12px] bg-white border border-[#EAE4DC]">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-[#57534E]">Staff counter link</p>
          <p className="text-[12.5px] font-mono text-[#1C1917] truncate" dir="ltr">
            {staffUrl}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void copyText(staffUrl, setCopiedStaff)}
          className="h-11 px-3.5 rounded-[10px] bg-[#FBF8F4] border border-[#EAE4DC] text-[13px] font-semibold text-[#1C1917] shrink-0 cursor-pointer hover:bg-[#EFECE7] transition-colors"
        >
          {copiedStaff ? "Copied ✓" : "Copy staff link"}
        </button>
      </div>
    </div>
  );
}
