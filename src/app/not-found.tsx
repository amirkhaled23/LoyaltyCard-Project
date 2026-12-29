"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n";

export default function NotFound() {
  const { lang } = useLanguage();
  const ar = lang === "ar";

  return (
    <main className="min-h-dvh bg-[#FBF8F4] flex items-center justify-center p-6 text-center">
      <div className="w-full max-w-sm bg-white rounded-[24px] p-8 border border-[#EAE4DC] shadow-[0_1px_2px_rgba(28,25,23,0.06),0_8px_24px_rgba(28,25,23,0.06)] space-y-4">
        <div className="flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/seal-mark.png"
            alt=""
            width={44}
            height={44}
            className="w-11 h-11 rounded-[13px] bg-white object-contain select-none"
          />
        </div>
        <p className="font-display text-[40px] font-bold text-[#A8532A] leading-none">
          404
        </p>
        <h1 className="font-display text-[22px] font-bold text-[#1C1917]">
          {ar ? "الصفحة مش موجودة" : "Page not found"}
        </h1>
        <p className="text-[14px] text-[#57534E]">
          {ar
            ? "اللينك ده مش موجود أو اتنقل لمكان تاني."
            : "This link does not exist or may have moved."}
        </p>
        <div className="flex flex-col gap-2 pt-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center w-full h-[48px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold transition-colors"
          >
            {ar ? "الصفحة الرئيسية" : "Back to home"}
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center w-full h-[44px] rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] text-[#1C1917] text-[14px] font-semibold hover:bg-[#EFECE7] transition-colors"
          >
            {ar ? "دخول أصحاب المحلات" : "Owner sign in"}
          </Link>
        </div>
      </div>
    </main>
  );
}
