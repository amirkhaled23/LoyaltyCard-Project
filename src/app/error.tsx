"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * A page that fails because its JavaScript was replaced mid-visit (a deploy
 * landed while the tab was open) heals itself: reload once, quietly, instead of
 * showing the shop an error card for something that is already fixed.
 */
function looksLikeStaleBuild(error: Error): boolean {
  const text = `${error?.name || ""} ${error?.message || ""}`;
  return /ChunkLoadError|Loading chunk|dynamically imported module|Importing a module script failed|Failed to fetch/i.test(
    text
  );
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    if (!looksLikeStaleBuild(error)) return;
    const key = "stamp_reloaded_for_build";
    try {
      if (sessionStorage.getItem(key) === "1") return;
      sessionStorage.setItem(key, "1");
    } catch {
      return;
    }
    setReloading(true);
    window.location.reload();
  }, [error]);

  if (reloading) {
    return (
      <main className="min-h-dvh bg-[#FBF8F4] flex items-center justify-center p-6 text-center">
        <p className="text-[14px] text-[#57534E]">لحظة… بنحدّث الصفحة</p>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-[#FBF8F4] flex items-center justify-center p-6 text-center">
      <div className="max-w-sm bg-white rounded-[24px] p-8 border border-[#EAE4DC] space-y-4">
        <h1 className="font-display text-[22px] font-bold text-[#1C1917]">
          حصلت مشكلة غير متوقعة
        </h1>
        <p className="text-[14px] text-[#57534E]">
          جرّب تحدث الصفحة أو ارجع للوحة التحكم.
        </p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full h-[48px] rounded-[14px] bg-[#A8532A] text-white text-[15px] font-semibold cursor-pointer"
          >
            جرّب تاني
          </button>
          <Link
            href="/app"
            className="w-full h-[48px] rounded-[14px] border border-[#EAE4DC] text-[#1C1917] text-[15px] font-medium inline-flex items-center justify-center"
          >
            روح للوحة التحكم
          </Link>
        </div>
        {error?.digest && (
          <p className="text-[11px] text-[#A8A29E] tabular-nums" dir="ltr">
            {error.digest}
          </p>
        )}
      </div>
    </main>
  );
}
