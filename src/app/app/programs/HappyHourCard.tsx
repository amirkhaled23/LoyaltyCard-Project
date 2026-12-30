"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import {
  formatHourLabel,
  isHappyHourActive,
  type HappyHourConfig,
} from "@/lib/shop-extras";

interface HappyHourCardProps {
  shop: {
    id: string;
    name: string;
    slug: string;
    brand_color: string;
    logo_url: string | null;
    reward_target: number;
    reward_label: string;
  };
  initialHappyHour: HappyHourConfig;
  unit: "stamps" | "points";
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);

export function HappyHourCard({
  shop,
  initialHappyHour,
  unit,
}: HappyHourCardProps) {
  const { lang } = useLanguage();
  const [enabled, setEnabled] = useState(initialHappyHour.enabled);
  const [startHour, setStartHour] = useState(initialHappyHour.startHour);
  const [endHour, setEndHour] = useState(initialHappyHour.endHour);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const activeNow = isHappyHourActive({
    enabled,
    multiplier: 2,
    startHour,
    endHour,
  });

  async function save() {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/owner/shop", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: shop.id,
          name: shop.name,
          slug: shop.slug,
          brand_color: shop.brand_color || "#A8532A",
          logo_url: shop.logo_url || "",
          reward_target: shop.reward_target,
          reward_label: shop.reward_label,
          happyHour: {
            enabled,
            startHour,
            endHour,
          },
        }),
      });
      if (!res.ok) {
        setMsg({
          ok: false,
          text:
            lang === "ar"
              ? "تعذر الحفظ — جرّب تاني"
              : "Could not save — please try again",
        });
        return;
      }
      setMsg({
        ok: true,
        text: lang === "ar" ? "تم حفظ ساعة السعادة" : "Happy Hour saved",
      });
    } catch {
      setMsg({
        ok: false,
        text:
          lang === "ar"
            ? "حصلت مشكلة في الاتصال"
            : "Connection error — try again",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="bg-white rounded-[22px] border border-[#EAE4DC] p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
              {lang === "ar"
                ? unit === "points"
                  ? "ساعة السعادة (2× نقاط)"
                  : "ساعة السعادة (2× أختام)"
                : unit === "points"
                  ? "Happy Hour (2× points)"
                  : "Happy Hour (2× stamps)"}
            </h2>
            {enabled && (
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${
                  activeNow
                    ? "bg-[#A8532A] text-white"
                    : "bg-[#F4EFE8] text-[#57534E] border border-[#EAE4DC]"
                }`}
              >
                {activeNow
                  ? lang === "ar"
                    ? "شغالة دلوقتي ×2"
                    : "Active now ×2"
                  : lang === "ar"
                    ? "مجدولة بتوقيت القاهرة"
                    : "Scheduled (Cairo time)"}
              </span>
            )}
          </div>
          <p className="text-[13px] text-[#57534E]">
            {lang === "ar"
              ? unit === "points"
                ? "في الساعات الهادية الكاشير يدي ضعف النقاط تلقائي عشان تجذب زيارات أكتر."
                : "في الساعات الهادية الكاشير يدي ختمين بدل ختم واحد تلقائي (والكارت بيوقف عند الهدف دايمًا)."
              : unit === "points"
                ? "Automatically award double points during quiet hours to boost traffic."
                : "Automatically award 2 stamps instead of 1 during quiet hours (always capped at the card target)."}
          </p>
        </div>
      </div>

      <label className="flex min-h-[44px] items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          className="w-[18px] h-[18px] accent-[#A8532A] shrink-0"
        />
        <span className="text-[14px] font-semibold text-[#1C1917]">
          {lang === "ar" ? "تفعيل ساعة السعادة (×2)" : "Enable Happy Hour (2×)"}
        </span>
      </label>

      {enabled && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label
              htmlFor="hh-start"
              className="block text-[13px] font-medium text-[#1C1917] mb-1"
            >
              {lang === "ar" ? "من الساعة (بتوقيت القاهرة)" : "Starts at (Cairo time)"}
            </label>
            <select
              id="hh-start"
              value={startHour}
              onChange={(e) => setStartHour(Number(e.target.value))}
              className="w-full h-[46px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px]"
            >
              {HOURS.map((h) => (
                <option key={h} value={h}>
                  {formatHourLabel(h, lang)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="hh-end"
              className="block text-[13px] font-medium text-[#1C1917] mb-1"
            >
              {lang === "ar" ? "إلى الساعة (بتوقيت القاهرة)" : "Ends at (Cairo time)"}
            </label>
            <select
              id="hh-end"
              value={endHour}
              onChange={(e) => setEndHour(Number(e.target.value))}
              className="w-full h-[46px] px-3.5 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px]"
            >
              {HOURS.map((h) => (
                <option key={h} value={h}>
                  {formatHourLabel(h, lang)}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {msg && (
        <p
          role="status"
          className={`text-[13px] font-medium ${
            msg.ok ? "text-[#1F7A4D]" : "text-[#C0362C]"
          }`}
        >
          {msg.text}
        </p>
      )}

      <button
        type="button"
        disabled={saving}
        onClick={() => void save()}
        className="inline-flex items-center justify-center min-h-[46px] px-6 rounded-[12px] bg-[#A8532A] hover:bg-[#934621] text-white text-[14px] font-semibold transition-colors cursor-pointer disabled:opacity-60"
      >
        {saving
          ? lang === "ar"
            ? "جاري الحفظ…"
            : "Saving…"
          : lang === "ar"
            ? "حفظ ساعة السعادة"
            : "Save Happy Hour"}
      </button>
    </section>
  );
}
