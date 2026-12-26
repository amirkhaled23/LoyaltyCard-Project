"use client";

import { useState } from "react";

export function CopyNumbersButton({ numbers }: { numbers: string[] }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(numbers.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className="min-h-[48px] px-4 rounded-[12px] bg-white border border-[#EAE4DC] text-[14px] font-medium text-[#1C1917]"
    >
      {copied ? "اتنسخت" : "انسخ الأرقام"}
    </button>
  );
}
