"use client";

import { brandDeep, textOnBrand } from "@/lib/color";
import { BRAND_PRESETS } from "@/lib/brand-presets";
import { useLanguage } from "@/lib/i18n";

export function BrandColorPicker({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (hex: string) => void;
  label: string;
}) {
  const { lang } = useLanguage();
  const current = (value || "").toLowerCase();

  return (
    <div>
      <label className="block text-[14px] font-medium mb-1.5">{label}</label>
      <div className="grid grid-cols-4 gap-2">
        {BRAND_PRESETS.map((preset) => {
          const selected = current === preset.hex.toLowerCase();
          return (
            <button
              key={preset.hex}
              type="button"
              onClick={() => onChange(preset.hex)}
              aria-pressed={selected}
              aria-label={lang === "ar" ? preset.nameAr : preset.nameEn}
              className={`h-[52px] rounded-[14px] flex items-center justify-center text-[15px] font-bold transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A8532A] ${
                selected ? "ring-2 ring-offset-2 ring-[#1C1917]" : "opacity-95"
              }`}
              style={{
                background: `linear-gradient(165deg, ${preset.hex} 0%, ${brandDeep(
                  preset.hex
                )} 100%)`,
                color: textOnBrand(preset.hex),
              }}
            >
              {selected ? "✓" : ""}
            </button>
          );
        })}
      </div>
    </div>
  );
}
