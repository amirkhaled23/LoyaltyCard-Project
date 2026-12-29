"use client";

import { useEffect } from "react";

/**
 * Keeps a broken settings screen from taking over the whole app, and shows the
 * error digest so it can be traced in the deployment logs.
 */
export default function SettingsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[settings] render failed:", error);
  }, [error]);

  return (
    <main className="min-h-dvh bg-[#FBF8F4] flex items-center justify-center p-6 text-center">
      <div className="max-w-sm bg-white rounded-[24px] p-8 border border-[#EAE4DC] space-y-4">
        <h1 className="font-display text-[20px] font-bold text-[#1C1917]">
          صفحة الإعدادات مش راضية تفتح
        </h1>
        <p className="text-[14px] text-[#57534E]">
          جرّب تحدّث الصفحة. لو رجعت تاني، ابعت الكود اللي تحت.
        </p>
        {error.digest && (
          <p className="text-[11px] text-[#57534E] font-mono break-all" dir="ltr">
            {error.digest}
          </p>
        )}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full h-[48px] rounded-[14px] bg-[#A8532A] text-white text-[15px] font-semibold cursor-pointer"
          >
            جرّب تاني
          </button>
          <a
            href="/app"
            className="w-full h-[48px] rounded-[14px] border border-[#EAE4DC] text-[#1C1917] text-[15px] font-medium inline-flex items-center justify-center"
          >
            روح للوحة التحكم
          </a>
        </div>
      </div>
    </main>
  );
}
