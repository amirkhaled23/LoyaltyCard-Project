"use client";

import { useEffect, useId, useState } from "react";
import { brandDeep, textOnBrand } from "@/lib/color";
import { BRAND_PRESETS } from "@/lib/brand-presets";
import { useLanguage } from "@/lib/i18n";

/** #RGB or #RRGGBB, in any case, with or without the hash. */
function normalizeHex(raw: string): string | null {
  const body = raw.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(body)) {
    return `#${body
      .split("")
      .map((c) => c + c)
      .join("")
      .toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(body)) {
    return `#${body.toUpperCase()}`;
  }
  return null;
}

export function BrandColorPicker({
  value,
  onChange,
  label,
  presets = true,
  showHint = true,
}: {
  value: string;
  onChange: (hex: string) => void;
  label: string;
  /** The preset grid. Off when the page already shows its own swatch row. */
  presets?: boolean;
  /** Hide the generic auto-text-colour note on screens with manual text colour controls. */
  showHint?: boolean;
}) {
  const { lang } = useLanguage();
  const ar = lang === "ar";
  const hexInputId = useId();
  const current = (value || "").toLowerCase();
  const [draft, setDraft] = useState(value || "#A8532A");
  const [invalid, setInvalid] = useState(false);

  // A preset or the native picker can change the colour from under the field.
  useEffect(() => {
    setDraft((prev) => (normalizeHex(prev) === value ? prev : value || "#A8532A"));
  }, [value]);

  function applyDraft(raw: string) {
    setDraft(raw);
    const hex = normalizeHex(raw);
    if (!hex) {
      setInvalid(raw.trim().length > 0);
      return;
    }
    setInvalid(false);
    if (hex.toLowerCase() !== current) onChange(hex);
  }

  const safe = normalizeHex(value) || "#A8532A";
  const onSafe = textOnBrand(safe);

  return (
    <div>
      <label htmlFor={hexInputId} className="block text-[14px] font-medium mb-1.5">{label}</label>

      {presets && (
      <div className="grid grid-cols-4 gap-2">
        {BRAND_PRESETS.map((preset) => {
          const selected = current === preset.hex.toLowerCase();
          return (
            <button
              key={preset.hex}
              type="button"
              onClick={() => {
                setInvalid(false);
                setDraft(preset.hex);
                onChange(preset.hex);
              }}
              aria-pressed={selected}
              aria-label={ar ? preset.nameAr : preset.nameEn}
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
      )}

      <div className={`${presets ? "mt-2.5" : ""} flex items-center gap-2`}>
        <label
          className="relative shrink-0 cursor-pointer"
          aria-label={ar ? "اختار لون" : "Pick a colour"}
          title={ar ? "اختار لون" : "Pick a colour"}
        >
          <span
            className="block w-[46px] h-[46px] rounded-[12px] border border-[#EAE4DC]"
            style={{ background: safe }}
          />
          <input
            type="color"
            value={safe}
            onChange={(e) => {
              const hex = e.target.value.toUpperCase();
              setInvalid(false);
              setDraft(hex);
              onChange(hex);
            }}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </label>

        <input
          id={hexInputId}
          type="text"
          dir="ltr"
          value={draft}
          onChange={(e) => applyDraft(e.target.value)}
          onBlur={() => {
            const hex = normalizeHex(draft);
            if (hex) setDraft(hex);
          }}
          placeholder="#A8532A"
          aria-label={ar ? "كود اللون" : "Hex colour"}
          aria-invalid={invalid || undefined}
          title={invalid ? (ar ? "كود لون مش صحيح" : "Not a valid hex colour") : undefined}
          className={`flex-1 h-[46px] px-3.5 rounded-[12px] border bg-[#FBF8F4] font-mono text-[14px] ${
            invalid ? "border-[#C0362C]" : "border-[#EAE4DC]"
          }`}
        />

        <span
          className="shrink-0 h-[46px] px-3 rounded-[12px] inline-flex items-center justify-center text-[13px] font-bold"
          style={{ background: safe, color: onSafe }}
          aria-hidden="true"
        >
          Aa
        </span>
      </div>

      {(invalid || showHint) && (
        <p className="mt-1.5 text-[12px] text-[#57534E]">
          {invalid
            ? ar
              ? "اكتب اللون بالشكل ده: #A8532A أو #A85"
              : "Use a hex colour like #A8532A, or the short #A85"
            : ar
            ? "أي لون تحبه. لون الكلام على الكارت بيتظبط لوحده حسب اللون."
            : "Any colour you like. The card picks its text colour from it automatically."}
        </p>
      )}
    </div>
  );
}
