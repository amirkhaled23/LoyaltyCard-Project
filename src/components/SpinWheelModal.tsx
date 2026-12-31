"use client";

import { useState } from "react";
import type { SpinWheelSlice } from "@/lib/shop-extras";

const FALLBACK_COLORS = [
  "#A8532A",
  "#262C36",
  "#C98963",
  "#1F7A4D",
  "#8C3F1E",
  "#4A5568",
  "#B5653B",
  "#1C1917",
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function slicePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polarToCartesian(cx, cy, r, endDeg);
  const end = polarToCartesian(cx, cy, r, startDeg);
  const largeArc = endDeg - startDeg <= 180 ? "0" : "1";
  return `M ${cx} ${cy} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

export function SpinWheelModal({
  open,
  onClose,
  token,
  shopName,
  slices,
  lang,
  onResult,
}: {
  open: boolean;
  onClose: () => void;
  token: string;
  shopName: string;
  slices: SpinWheelSlice[];
  lang: "ar" | "en";
  onResult: (result: {
    slice: SpinWheelSlice;
    appliedDelta: number;
    stamps: number;
    points: number;
  }) => void;
}) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [won, setWon] = useState<{
    slice: SpinWheelSlice;
    appliedDelta: number;
  } | null>(null);

  if (!open) return null;

  const count = Math.max(2, slices.length);
  const arc = 360 / count;

  async function handleSpin() {
    if (spinning || won) return;
    setError(null);
    setSpinning(true);
    try {
      const res = await fetch(`/api/card/${encodeURIComponent(token)}/spin`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        alreadySpun?: boolean;
        sliceIndex?: number;
        slice?: SpinWheelSlice;
        appliedDelta?: number;
        stamps?: number;
        points?: number;
      };
      if (!res.ok || typeof data.sliceIndex !== "number" || !data.slice) {
        setSpinning(false);
        setError(
          data.error ||
            (lang === "ar"
              ? "مقدرناش نلف العجلة دلوقتي، جرّب تاني."
              : "Could not spin right now — please try again.")
        );
        return;
      }

      // Compute exact rotation so the center of sliceIndex lands straight under the top pointer (0 deg).
      const centerAngle = data.sliceIndex * arc + arc / 2;
      const targetMod = (360 - centerAngle) % 360;
      const spins = 5 * 360;
      setRotation(spins + targetMod);

      setTimeout(() => {
        setSpinning(false);
        setWon({
          slice: data.slice!,
          appliedDelta: data.appliedDelta ?? 0,
        });
        onResult({
          slice: data.slice!,
          appliedDelta: data.appliedDelta ?? 0,
          stamps: data.stamps ?? 0,
          points: data.points ?? 0,
        });
      }, 4100);
    } catch {
      setSpinning(false);
      setError(
        lang === "ar"
          ? "حصلت مشكلة في الاتصال — جرّب تاني."
          : "Network error — please try again."
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === "ar" ? "عجلة الحظ الترحيبية" : "Welcome Lucky Wheel"}
      onClick={() => {
        if (!spinning) onClose();
      }}
    >
      <div
        className="w-full max-w-[380px] rounded-[26px] bg-[#FBF8F4] border border-[#EAE4DC] p-5 shadow-2xl space-y-4 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="text-start">
            <h2 className="font-display text-[19px] font-bold text-[#1C1917]">
              {lang === "ar" ? "عجلة الحظ الترحيبية 🎡" : "Welcome Lucky Wheel 🎡"}
            </h2>
            <p className="text-[12.5px] text-[#57534E]">
              {lang === "ar"
                ? `هدية ترحيبية من ${shopName} — لفة واحدة مجانية!`
                : `Welcome gift from ${shopName} — one free spin!`}
            </p>
          </div>
          <button
            type="button"
            disabled={spinning}
            onClick={onClose}
            aria-label={lang === "ar" ? "إغلاق" : "Close"}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#57534E] hover:bg-[#EAE4DC]/60 cursor-pointer disabled:opacity-40"
          >
            ✕
          </button>
        </div>

        {/* Wheel */}
        <div className="relative mx-auto w-[276px] h-[276px] flex items-center justify-center">
          {/* Top pointer */}
          <div
            className="absolute -top-2 left-1/2 -translate-x-1/2 z-20"
            style={{
              width: 0,
              height: 0,
              borderLeft: "12px solid transparent",
              borderRight: "12px solid transparent",
              borderTop: "20px solid #1C1917",
              filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.25))",
            }}
          />

          <div
            className="w-full h-full rounded-full shadow-[0_10px_30px_rgba(28,25,23,0.18)] border-[6px] border-white overflow-hidden"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning
                ? "transform 4s cubic-bezier(0.15, 0.85, 0.25, 1)"
                : "none",
            }}
          >
            <svg viewBox="0 0 260 260" className="w-full h-full block">
              {slices.map((s, idx) => {
                const start = idx * arc;
                const end = start + arc;
                const mid = start + arc / 2;
                const fill = s.color || FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
                const textPos = polarToCartesian(130, 130, 82, mid);
                const shortLabel =
                  s.label.length > 18 ? `${s.label.slice(0, 17)}…` : s.label;
                return (
                  <g key={s.id || idx}>
                    <path d={slicePath(130, 130, 130, start, end)} fill={fill} stroke="#FFFFFF" strokeWidth="2" />
                    <text
                      x={textPos.x}
                      y={textPos.y}
                      fill="#FFFFFF"
                      fontSize="10.5"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${mid > 90 && mid < 270 ? mid + 90 : mid - 90}, ${textPos.x}, ${textPos.y})`}
                    >
                      {shortLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <button
            type="button"
            disabled={spinning || Boolean(won)}
            onClick={() => void handleSpin()}
            className="absolute z-10 w-[68px] h-[68px] rounded-full bg-white border-[4px] border-[#1C1917] text-[#1C1917] font-display font-bold text-[15px] shadow-md cursor-pointer hover:scale-105 active:scale-95 transition-transform disabled:opacity-90 disabled:cursor-default"
          >
            {spinning ? "…" : won ? "🎉" : lang === "ar" ? "لف!" : "Spin"}
          </button>
        </div>

        {error && (
          <p className="text-[13px] font-medium text-[#C0362C]">{error}</p>
        )}

        {won ? (
          <div className="rounded-[16px] bg-white border border-[#EAE4DC] p-4 space-y-2.5">
            <p className="text-[15px] font-bold text-[#1C1917]">
              {won.slice.type === "none"
                ? lang === "ar"
                  ? "معلش المرة دي! شرفتنا ❤️"
                  : "Better luck next time! Welcome ❤️"
                : lang === "ar"
                  ? `مبروك! كسبت: ${won.slice.label}`
                  : `Congrats! You won: ${won.slice.label}`}
            </p>
            <p className="text-[12.5px] text-[#57534E]">
              {won.slice.type === "bonus" && won.appliedDelta > 0
                ? lang === "ar"
                  ? "الهدية اتضافت فورًا على كارتك!"
                  : "Your bonus was added straight to your card!"
                : won.slice.type === "perk"
                  ? lang === "ar"
                    ? "ورّي الشاشة دي أو كارتك للكاشير في زيارتك الجاية عشان تستلم هديتك!"
                    : "Show this badge on your card to the cashier on your next visit!"
                  : lang === "ar"
                    ? "اجمع أختامك مع كل زيارة عشان تاخد مكافأتك!"
                    : "Collect on every visit to unlock your reward!"}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[46px] rounded-[12px] bg-[#1C1917] text-white text-[14px] font-semibold cursor-pointer"
            >
              {lang === "ar" ? "شوف كارتك" : "View your card"}
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={spinning}
            onClick={() => void handleSpin()}
            className="w-full min-h-[48px] rounded-[14px] bg-[#A8532A] hover:bg-[#934621] text-white text-[15px] font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            {spinning
              ? lang === "ar"
                ? "العجلة بتلف… 🍀"
                : "Spinning… 🍀"
              : lang === "ar"
                ? "لف العجلة واكسب هديتك 🎉"
                : "Spin now & win 🎉"}
          </button>
        )}
      </div>
    </div>
  );
}
