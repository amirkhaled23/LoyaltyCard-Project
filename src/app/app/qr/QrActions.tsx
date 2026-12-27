"use client";

import { useState } from "react";

/** English only: this page is a printed counter sheet, not dashboard copy. */
export function QrActions({
  joinUrl,
  pngDataUrl,
  fileName,
}: {
  joinUrl: string;
  pngDataUrl: string;
  fileName: string;
}) {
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
        {copied ? "Link copied ✓" : "Copy join link"}
      </button>
      <a
        href={pngDataUrl}
        download={fileName}
        className="flex-1 h-11 px-4 rounded-[12px] bg-[#A8532A] text-white text-[14px] font-semibold inline-flex items-center justify-center"
      >
        Download PNG
      </a>
    </div>
  );
}
