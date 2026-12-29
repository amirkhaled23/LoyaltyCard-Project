"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n";

export default function CardNotFound() {
  const { lang } = useLanguage();
  const ar = lang === "ar";

  return (
    <main className="min-h-dvh flex items-center justify-center p-5 bg-[#FBF8F4] text-center">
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
        <h1 className="font-display text-[20px] font-bold text-[#1C1917]">
          {ar ? "الكارت ده مش موجود" : "Card not found"}
        </h1>
        <p className="text-[14px] text-[#57534E]">
          {ar
            ? "اطلب من الموظف عند الكاشير يفتحلك كارتك أو يبعتلك لينك جديد."
            : "Ask staff at the counter to reopen your card or scan the shop's QR code."}
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center w-full h-[48px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-semibold transition-colors"
        >
          {ar ? "الصفحة الرئيسية" : "Back to Seal"}
        </Link>
      </div>
    </main>
  );
}
