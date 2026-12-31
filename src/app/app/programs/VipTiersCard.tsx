"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import type { VipTiersConfig } from "@/lib/shop-extras";

interface VipTiersCardProps {
  shop: {
    id: string;
    name: string;
    slug: string;
    brand_color: string;
    logo_url: string | null;
    reward_target: number;
    reward_label: string;
  };
  initialVip: VipTiersConfig;
  unit: "stamps" | "points";
}

export function VipTiersCard({ shop, initialVip, unit }: VipTiersCardProps) {
  const { lang } = useLanguage();
  const [enabled, setEnabled] = useState(initialVip.enabled);
  const [silverAt, setSilverAt] = useState(String(initialVip.silverAt));
  const [goldAt, setGoldAt] = useState(String(initialVip.goldAt));
  const [silverPerk, setSilverPerk] = useState(initialVip.silverPerk);
  const [goldPerk, setGoldPerk] = useState(initialVip.goldPerk);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const unitLabelAr = unit === "points" ? "نقطة" : "ختم";
  const unitLabelEn = unit === "points" ? "points" : "stamps";

  async function save() {
    setSaving(true);
    setMsg(null);
    const sNum = Math.max(1, Math.round(Number(silverAt) || (unit === "points" ? 200 : 10)));
    const gRaw = Math.max(2, Math.round(Number(goldAt) || (unit === "points" ? 500 : 25)));
    const gNum = gRaw > sNum ? gRaw : sNum + (unit === "points" ? 100 : 5);
    setSilverAt(String(sNum));
    setGoldAt(String(gNum));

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
          vip: {
            enabled,
            silverAt: sNum,
            goldAt: gNum,
            silverPerk: silverPerk.trim(),
            goldPerk: goldPerk.trim(),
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
            ? "تم حفظ مستويات VIP وتحديث الكروت"
            : "VIP tiers saved and passes notified",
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
            ? "مستويات VIP التلقائية (برونزي / فضي / ذهبي 👑)"
            : "Automatic VIP Tiers (Bronze / Silver / Gold 👑)"}
        </h2>
        <p className="text-[13px] text-[#57534E]">
          {lang === "ar"
            ? `العميل أول ما يجمع عدد ${unitLabelAr} معين على مدار تاريخه، كارت الويب و Apple Wallet بيتحول لونه تلقائي للفضي أو الذهبي ويوصله إشعار بالترقية.`
            : `As customers hit lifetime ${unitLabelEn} milestones, their Web Card & Apple Wallet automatically transform into Silver or Gold with a perk & upgrade alert.`}
        </p>
      </div>

      {/* Swatches preview */}
      <div className="grid grid-cols-3 gap-2">
        <div
          className="rounded-[12px] p-2.5 text-center border border-[#EAE4DC]"
          style={{ backgroundColor: shop.brand_color || "#A8532A", color: "#FFFFFF" }}
        >
          <span className="block text-[11px] font-bold">
            {lang === "ar" ? "برونزي" : "Bronze"}
          </span>
          <span className="block text-[10px] opacity-85">
            {lang === "ar" ? "البداية" : "Start"}
          </span>
        </div>
        <div
          className="rounded-[12px] p-2.5 text-center border border-[#3B4453]"
          style={{ backgroundColor: "#262C36", color: "#F3F6FA" }}
        >
          <span className="block text-[11px] font-bold">
            {lang === "ar" ? "VIP فضي ⭐" : "Silver VIP ⭐"}
          </span>
          <span className="block text-[10px] text-[#B8C4D4] tabular-nums">
            {silverAt}+ {lang === "ar" ? unitLabelAr : unitLabelEn}
          </span>
        </div>
        <div
          className="rounded-[12px] p-2.5 text-center border border-[#5A4820]"
          style={{ backgroundColor: "#1A150E", color: "#F7D98C" }}
        >
          <span className="block text-[11px] font-bold">
            {lang === "ar" ? "VIP ذهبي 👑" : "Gold VIP 👑"}
          </span>
          <span className="block text-[10px] text-[#D4AF37] tabular-nums">
            {goldAt}+ {lang === "ar" ? unitLabelAr : unitLabelEn}
          </span>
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
          {lang === "ar" ? "تفعيل نظام مستويات VIP" : "Enable VIP tiers"}
        </span>
      </label>

      {enabled && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] p-3.5 space-y-2.5">
            <p className="text-[13px] font-bold text-[#1C1917]">
              {lang === "ar" ? "المستوى الفضي ⭐" : "Silver tier ⭐"}
            </p>
            <div>
              <label className="block text-[12px] text-[#57534E] mb-1">
                {lang === "ar"
                  ? `بعد إجمالي كام ${unitLabelAr}؟`
                  : `Lifetime ${unitLabelEn} needed`}
              </label>
              <input
                type="number"
                min={1}
                dir="ltr"
                value={silverAt}
                onChange={(e) => setSilverAt(e.target.value)}
                className="w-full h-[42px] px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[14px] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[12px] text-[#57534E] mb-1">
                {lang === "ar" ? "ميزة الفضي (اختياري)" : "Silver perk (optional)"}
              </label>
              <input
                type="text"
                maxLength={100}
                value={silverPerk}
                onChange={(e) => setSilverPerk(e.target.value)}
                placeholder={lang === "ar" ? "خصم 10% على الحلوى" : "10% off pastries"}
                className="w-full h-[42px] px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[13.5px]"
              />
            </div>
          </div>

          <div className="rounded-[14px] border border-[#EAE4DC] bg-[#FBF8F4] p-3.5 space-y-2.5">
            <p className="text-[13px] font-bold text-[#1C1917]">
              {lang === "ar" ? "المستوى الذهبي 👑" : "Gold tier 👑"}
            </p>
            <div>
              <label className="block text-[12px] text-[#57534E] mb-1">
                {lang === "ar"
                  ? `بعد إجمالي كام ${unitLabelAr}؟`
                  : `Lifetime ${unitLabelEn} needed`}
              </label>
              <input
                type="number"
                min={2}
                dir="ltr"
                value={goldAt}
                onChange={(e) => setGoldAt(e.target.value)}
                className="w-full h-[42px] px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[14px] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[12px] text-[#57534E] mb-1">
                {lang === "ar" ? "ميزة الذهبي (اختياري)" : "Gold perk (optional)"}
              </label>
              <input
                type="text"
                maxLength={100}
                value={goldPerk}
                onChange={(e) => setGoldPerk(e.target.value)}
                placeholder={lang === "ar" ? "خصم 15% + أولوية" : "15% off + priority"}
                className="w-full h-[42px] px-3 rounded-[10px] border border-[#EAE4DC] bg-white text-[13.5px]"
              />
            </div>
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
            ? "حفظ مستويات VIP"
            : "Save VIP tiers"}
      </button>
    </section>
  );
}
