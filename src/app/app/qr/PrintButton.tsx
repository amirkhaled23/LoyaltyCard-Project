"use client";

/** English only: the counter sheet is printed, so its controls match it. */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="h-9 px-4 rounded-[10px] bg-[#A8532A] hover:bg-[#934621] text-white text-[13px] font-semibold transition-colors cursor-pointer"
    >
      Print
    </button>
  );
}
