"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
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
      </div>
    </main>
  );
}
