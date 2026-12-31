"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import {
  defaultSpinSlices,
  type SpinSliceType,
  type SpinWheelConfig,
  type SpinWheelSlice,
} from "@/lib/shop-extras";

interface SpinWheelCardProps {
  shop: {
    id: string;
    name: string;
    slug: string;
    brand_color: string;
    logo_url: string | null;
    reward_target: number;
    reward_label: string;
  };
  initialSpinWheel: SpinWheelConfig;
  unit: "stamps" | "points";
}

export function SpinWheelCard({ shop, initialSpinWheel, unit }: SpinWheelCardProps) {
  const { lang } = useLanguage();
  const [enabled, setEnabled] = useState(initialSpinWheel.enabled);
  const [slices, setSlices] = useState<SpinWheelSlice[]>(
    initialSpinWheel.slices.length >= 2
      ? initialSpinWheel.slices
      : defaultSpinSlices(unit)
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const unitLabelAr = unit === "points" ? "نقطة" : "ختم";
  const maxBonus = unit === "points" ? 200 : 5;

  function updateSlice(idx: number, patch: Partial<SpinWheelSlice>) {
    setSlices((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, ...patch } : s))
    );
  }

  function addSlice() {
    if (slices.length >= 8) return;
    setSlices((prev) => [
      ...prev,
      {
        id: `s_${Date.now().toString(36)}`,
        label: unit === "points" ? "+10 نقط هدية 🎁" : "+1 ختم هدية 🎁",
        type: "bonus",
        amount: unit === "points" ? 10 : 1,
      },
    ]);
  }

  function removeSlice(idx: number) {
    if (slices.length <= 2) return;
    setSlices((prev) => prev.filter((_, i) => i !== idx));
  }

  async function save() {
    setSaving(true);
    setMsg(null);
    const cleanSlices = slices
      .map((s, i) => ({
        id: s.id || `s_${i + 1}`,
        label: s.label.trim().slice(0, 60),
        type: s.type,
        amount:
          s.type === "bonus"
            ? Math.max(1, Math.min(maxBonus, Math.round(Number(s.amount) || 1)))
            : 0,
        color: s.color,
      }))
      .filter((s) => s.label.length > 0);

    if (cleanSlices.length < 2) {
      setSaving(false);
      setMsg({
        ok: false,
        text:
          lang === "ar"
            ? "لازم يكون في جائزتين على الأقل في العجلة."
            : "Add at least 2 prize slices.",
      });
      return;
    }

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
          spinWheel: {
            enabled,
            slices: cleanSlices,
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
        text:
          lang === "ar"
            ? "تم حفظ عجلة الحظ الترحيبية ✓"
            : "Spin-to-Win wheel saved ✓",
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
      <div className="space-y-1">
        <h2 className="font-display text-[17px] font-bold text-[#1C1917]">
          {lang === "ar"
            ? "عجلة الحظ عند التسجيل (Spin-to-Win 🎡)"
            : "Spin-to-Win Welcome Bonus 🎡"}
        </h2>
        <p className="text-[13px] text-[#57534E]">
          {lang === "ar"
            ? "أول ما العميل يسجل بالـ QR، يلف العجلة مرة واحدة وياخد هدية ترحيبية فورية — بترفع نسبة تسجيل العملاء على الكاشير بشكل ضخم."
            : "Brand-new customers get one animated wheel spin right after joining to win a bonus stamp, points, or perk."}
        </p>
      </div>

      <label className="flex min-h-[44px] items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          className="w-[18px] h-[18px] accent-[#A8532A] shrink-0"
        />
        <span className="text-[14px] font-semibold text-[#1C1917]">
          {lang === "ar"
            ? "تفعيل عجلة الحظ للعملاء الجدد"
            : "Enable Spin-to-Win for new members"}
        </span>
      </label>

      {enabled && (
        <div className="space-y-2.5 pt-1">
          {slices.map((s, idx) => (
            <div
              key={s.id || idx}
              className="rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
            >
              <div className="sm:col-span-5">
                <input
                  type="text"
                  maxLength={60}
                  value={s.label}
                  onChange={(e) => updateSlice(idx, { label: e.target.value })}
                  placeholder={lang === "ar" ? "اسم الجائزة" : "Prize label"}
                  className="w-full h-[40px] px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px]"
                />
              </div>
              <div className="sm:col-span-4">
                <select
                  value={s.type}
                  onChange={(e) =>
                    updateSlice(idx, {
                      type: e.target.value as SpinSliceType,
                      amount:
                        e.target.value === "bonus"
                          ? Math.max(1, s.amount || (unit === "points" ? 10 : 1))
                          : 0,
                    })
                  }
                  className="w-full h-[40px] px-2.5 rounded-[10px] border border-[#EAE4DC] bg-white text-[12.5px]"
                >
                  <option value="bonus">
                    {lang === "ar" ? `إضافة ${unitLabelAr} تلقائي` : `Auto ${unit}`}
                  </option>
                  <option value="perk">
                    {lang === "ar" ? "هدية/خصم (شاشة)" : "Perk / coupon badge"}
                  </option>
                  <option value="none">
                    {lang === "ar" ? "حظ أوفر" : "Try again (no bonus)"}
                  </option>
                </select>
              </div>
              <div className="sm:col-span-2">
                {s.type === "bonus" ? (
                  <input
                    type="number"
                    min={1}
                    max={maxBonus}
                    dir="ltr"
                    value={s.amount}
                    onChange={(e) =>
                      updateSlice(idx, {
                        amount: Math.max(
                          1,
                          Math.min(maxBonus, Math.round(Number(e.target.value) || 1))
                        ),
                      })
                    }
                    className="w-full h-[40px] px-2.5 rounded-[10px] border border-[#EAE4DC] bg-white text-[13px] tabular-nums"
                  />
                ) : (
                  <span className="block text-center text-[11.5px] text-[#57534E]">—</span>
                )}
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <button
                  type="button"
                  disabled={slices.length <= 2}
                  onClick={() => removeSlice(idx)}
                  aria-label="Remove slice"
                  className="w-9 h-9 rounded-[8px] border border-[#EAE4DC] bg-white text-[#57534E] hover:text-[#C0362C] cursor-pointer disabled:opacity-35"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}

          {slices.length < 8 && (
            <button
              type="button"
              onClick={addSlice}
              className="min-h-[40px] px-3.5 rounded-[10px] border border-dashed border-[#A8532A] text-[#A8532A] text-[12.5px] font-semibold hover:bg-[#FFF8F3] cursor-pointer"
            >
              {lang === "ar" ? "+ إضافة جائزة" : "+ Add slice"}
            </button>
          )}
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
            ? "حفظ عجلة الحظ"
            : "Save lucky wheel"}
      </button>
    </section>
  );
}
