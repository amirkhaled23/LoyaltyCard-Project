"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandColorPicker } from "@/components/BrandColorPicker";
import { WalletPassPreview } from "@/components/WalletPassPreview";
import { GooglePassPreview } from "@/components/GooglePassPreview";
import { CARD_ACCENT_PRESETS, CARD_BG_PRESETS } from "@/lib/brand-presets";
import { contrastRatio } from "@/lib/color";
import { useLanguage } from "@/lib/i18n";

export interface WalletDesignFormProps {
  shop: {
    name: string;
    slug: string;
    logoUrl: string | null;
    rewardLabel: string;
    brandColor: string;
    mode: "stamps" | "points";
  };
  initial: {
    bg: string;
    fg: string;
    label: string;
    stripUrl: string | null;
  };
  defaults: { bg: string; fg: string; label: string };
  preview: {
    count: number;
    target: number;
    code: string;
    qrSvg: string | null;
    /** The sample holder's name: Google shows it, Apple's card does not. */
    memberName: string;
  };
}

const copy = {
  en: {
    intro:
      "The card customers keep in their phone's wallet. Set its colours and strip here; the shop name, logo and reward come from the Card page.",
    previewTitle: "Preview",
    previewHint: "Both cards are drawn from the same values, so they change together.",
    sampleNote: "Counts shown are a sample.",
    googleNote:
      "Google picks the text colours itself and crops the logo into a circle; the text and label colours above are Apple's.",
    colorsTitle: "Colours",
    bgCustom: "Or pick a colour",
    textTitle: "Text colour",
    textLight: "Light",
    textDark: "Dark",
    accentTitle: "Accent",
    accentHint: "The small labels: STAMPS, PROGRESS, REWARD.",
    accentCustom: "Or pick a colour",
    bgLabel: "Card background",
    fgLabel: "Text colour",
    labelLabel: "Label colour",
    labelHint: "The small lines: STAMPS, PROGRESS, REWARD.",
    resetColors: "Back to the shop colour",
    contrastLow:
      "This text is hard to read on this background. Pick a lighter or darker text colour.",
    contrastOk: (ratio: number) => `Contrast ${ratio.toFixed(1)}:1 — readable.`,
    stripTitle: "Strip image",
    stripHint:
      "The wide picture across the middle of the card. 375 × 144. Leave it empty and we draw your name on the card colour instead.",
    stripUpload: "Upload an image",
    stripReplace: "Replace the image",
    stripRemove: "Use the drawn strip",
    stripUploading: "Uploading…",
    stripFailed: "The image did not upload. Try a PNG or JPG under 2 MB.",
    stripUsing: "Using the image you uploaded.",
    stripGenerated: "Using the drawn strip.",
    save: "Save",
    saving: "Saving…",
    saved: "Saved. The card uses these from now on.",
    saveFailed: "Could not save. Try again.",
    migrationPending:
      "Saved, but this database is missing the new columns. Run the wallet_design migration and save again.",
    fromSettings: "Name, logo and reward come from the Card page",
    openSettings: "Open the Card page",
    liveNote:
      "These colours are saved for the card Seal issues itself. The pass customers hold today is built from the shared template, so it does not use them yet.",
    brandSame: "Same as your brand colour.",
    brandDifferent: (hex: string) =>
      `Different from your brand colour ${hex}. Your web card keeps that one.`,
    useBrand: "Use the brand colour",
  },
  ar: {
    intro:
      "ده الكارت اللي العميل بيحتفظ بيه في محفظة موبايله. ظبّط ألوانه وشريطه من هنا، واسم المحل واللوجو والمكافأة جايين من صفحة الكارت.",
    previewTitle: "المعاينة",
    previewHint: "الكارتين مرسومين من نفس القيم، فبيتغيروا مع بعض.",
    sampleNote: "الأرقام دي مثال.",
    googleNote:
      "جوجل بيختار لون النص بنفسه وبيقص اللوجو دايرة؛ لون النص والعناوين اللي فوق بتاع أبل.",
    colorsTitle: "الألوان",
    bgCustom: "أو اختار لون",
    textTitle: "لون النص",
    textLight: "فاتح",
    textDark: "غامق",
    accentTitle: "لون العناوين",
    accentHint: "السطور الصغيرة: STAMPS و PROGRESS و REWARD.",
    accentCustom: "أو اختار لون",
    bgLabel: "لون خلفية الكارت",
    fgLabel: "لون النص",
    labelLabel: "لون العناوين الصغيرة",
    labelHint: "السطور الصغيرة: STAMPS و PROGRESS و REWARD.",
    resetColors: "رجّع لون المحل",
    contrastLow: "النص ده صعب يتقري على الخلفية دي. اختار لون أفتح أو أغمق.",
    contrastOk: (ratio: number) => `التباين ${ratio.toFixed(1)}:1 — مقروء.`,
    stripTitle: "صورة الشريط",
    stripHint:
      "الصورة العريضة اللي في نص الكارت. ٣٧٥ × ١٤٤. لو سبتها فاضية بنكتب اسمك على لون الكارت.",
    stripUpload: "ارفع صورة",
    stripReplace: "غيّر الصورة",
    stripRemove: "استخدم الشريط المرسوم",
    stripUploading: "بنرفع…",
    stripFailed: "الصورة ما اترفعتش. جرّب PNG أو JPG أقل من ٢ ميجا.",
    stripUsing: "بنستخدم الصورة اللي رفعتها.",
    stripGenerated: "بنستخدم الشريط المرسوم.",
    save: "حفظ",
    saving: "بنحفظ…",
    saved: "اتحفظ. الكارت هيستخدم الشكل ده من دلوقتي.",
    saveFailed: "مقدرناش نحفظ. جرّب تاني.",
    migrationPending:
      "اتحفظ، بس الداتابيز لسه ناقصها الأعمدة الجديدة. شغّل migration بتاع wallet_design واحفظ تاني.",
    fromSettings: "الاسم واللوجو والمكافأة من صفحة الكارت",
    openSettings: "افتح صفحة الكارت",
    liveNote:
      "الألوان دي بتتحفظ لكارت سيل نفسه. الكارت اللي مع العملاء دلوقتي بيتعمل من القالب المشترك، فمش بيستخدمها لسه.",
    brandSame: "زي لون البراند بتاعك.",
    brandDifferent: (hex: string) =>
      `مختلف عن لون البراند ${hex}. الويب كارد بيفضل بيه.`,
    useBrand: "استخدم لون البراند",
  },
} as const;

export function WalletDesignForm({
  shop,
  initial,
  defaults,
  preview,
}: WalletDesignFormProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang];
  const ar = lang === "ar";

  const [bg, setBg] = useState(initial.bg);
  const [fg, setFg] = useState(initial.fg);
  const [label, setLabel] = useState(initial.label);
  const [stripUrl, setStripUrl] = useState<string | null>(initial.stripUrl);
  // On a phone one card at a readable size beats two at half of it; from tablet
  // width up both fit, so the switch disappears.
  const [mobileCard, setMobileCard] = useState<"apple" | "google">("apple");

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const ratio = contrastRatio(bg, fg);

  async function uploadStrip(file: File) {
    setError(null);
    setSaved(null);
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/owner/logo", { method: "POST", body: form });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(t.stripFailed);
        return;
      }
      setStripUrl(data.url);
    } catch {
      setError(t.stripFailed);
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    setSaving(true);
    setError(null);
    setSaved(null);
    try {
      const res = await fetch("/api/owner/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bg_color: bg,
          fg_color: fg,
          label_color: label,
          strip_url: stripUrl,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        missing_columns?: string[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || t.saveFailed);
        return;
      }
      setSaved(
        data.missing_columns && data.missing_columns.length > 0
          ? t.migrationPending
          : t.saved
      );
      router.refresh();
    } catch {
      setError(t.saveFailed);
    } finally {
      setSaving(false);
    }
  }

  const status = (
    <>
      {error && (
        <p className="text-[13.5px] font-medium text-[#C0362C]" role="alert">
          {error}
        </p>
      )}
      {saved && <p className="text-[13.5px] font-medium text-[#2F6B3A]">{saved}</p>}
    </>
  );

  const saveButton = (extra: string) => (
    <button
      type="button"
      onClick={() => void save()}
      disabled={saving}
      className={`h-[52px] rounded-[16px] bg-[#1C1917] text-white text-[16px] font-semibold disabled:opacity-60 ${extra}`}
    >
      {saving ? t.saving : t.save}
    </button>
  );

  return (
    <div dir={ar ? "rtl" : "ltr"}>
      <p className="text-[14px] leading-relaxed text-[#57534E] max-w-[620px]">{t.intro}</p>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:items-start">
        {/* ---- the card, on top on a phone and stuck there while you edit ---- */}
        <div className="order-1 lg:order-2">
          <div className="sticky top-0 z-10 -mx-5 px-5 pt-2 pb-3 bg-[#FBF8F4]/95 backdrop-blur border-b border-[#EAE4DC] lg:static lg:mx-0 lg:px-0 lg:pt-0 lg:pb-0 lg:bg-transparent lg:backdrop-blur-none lg:border-0">
            <div className="flex items-baseline gap-2">
              <h2 className="text-[15px] font-semibold text-[#1C1917]">{t.previewTitle}</h2>
              <span className="text-[12px] text-[#8C8780]">{t.sampleNote}</span>
            </div>

            <div className="mt-2.5 flex sm:hidden rounded-[12px] bg-[#EAE4DC] p-1 gap-1">
              {(["apple", "google"] as const).map((option) => {
                const active = mobileCard === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMobileCard(option)}
                    className={`flex-1 h-[34px] rounded-[9px] text-[12.5px] font-semibold transition-colors ${
                      active ? "bg-white text-[#1C1917]" : "text-[#57534E]"
                    }`}
                  >
                    {option === "apple" ? "Apple Wallet" : "Google Wallet"}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 rounded-[20px] bg-[#F2F0EC] p-2.5 sm:p-3.5 mx-auto w-full max-w-[260px] sm:max-w-none">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3.5">
                <div className={mobileCard === "apple" ? "" : "hidden sm:block"}>
                  <p className="hidden sm:block text-[10.5px] font-semibold tracking-wide text-[#78716C] mb-1.5 uppercase">
                    Apple Wallet
                  </p>
                  <WalletPassPreview
                    shopName={shop.name}
                    logoUrl={shop.logoUrl}
                    stripUrl={stripUrl}
                    rewardLabel={shop.rewardLabel}
                    count={preview.count}
                    target={preview.target}
                    mode={shop.mode}
                    bg={bg}
                    fg={fg}
                    labelColor={label}
                    qrSvg={preview.qrSvg}
                    code={preview.code}
                  />
                </div>
                <div className={mobileCard === "google" ? "" : "hidden sm:block"}>
                  <p className="hidden sm:block text-[10.5px] font-semibold tracking-wide text-[#78716C] mb-1.5 uppercase">
                    Google Wallet
                  </p>
                  <GooglePassPreview
                    shopName={shop.name}
                    logoUrl={shop.logoUrl}
                    stripUrl={stripUrl}
                    memberName={preview.memberName}
                    rewardLabel={shop.rewardLabel}
                    count={preview.count}
                    target={preview.target}
                    mode={shop.mode}
                    bg={bg}
                    qrSvg={preview.qrSvg}
                  />
                </div>
              </div>
            </div>

            <p className="mt-2 text-[12px] leading-relaxed text-[#8C8780]">{t.previewHint}</p>
            <p className="mt-1 hidden lg:block text-[12px] leading-relaxed text-[#8C8780]">
              {t.googleNote}
            </p>
          </div>

          {/* the save sits under the card, where the eye ends up */}
          <div className="mt-4 hidden lg:block space-y-3">
            {status}
            <section className="rounded-[18px] border border-[#EAE4DC] bg-white p-4 flex items-center justify-between gap-3">
              <p className="text-[13px] text-[#57534E]">{t.fromSettings}</p>
              <a
                href="/app/programs"
                className="text-[13px] font-medium text-[#A8532A] underline underline-offset-2 shrink-0"
              >
                {t.openSettings}
              </a>
            </section>
            {saveButton("w-full")}
          </div>
        </div>

        {/* ---- the controls ---- */}
        <div className="order-2 lg:order-1 space-y-4 pb-28 lg:pb-0">
          {/* what these settings do today, said before he changes one */}
          <p className="rounded-[14px] bg-[#FFF7ED] px-4 py-3 text-[12.5px] leading-relaxed text-[#8A5A2B]">
            {t.liveNote}
          </p>

          <section className="rounded-[18px] border border-[#EAE4DC] bg-white p-5 space-y-5">
            <h2 className="text-[15px] font-semibold text-[#1C1917]">{t.colorsTitle}</h2>

            {/* background: one tap from the strip, or the picker for anything else */}
            <div>
              <p className="block text-[14px] font-medium mb-1.5">{t.bgLabel}</p>
              <div className="grid grid-cols-8 gap-1.5 mb-2.5">
                {CARD_BG_PRESETS.map((preset) => {
                  const selected = bg.toUpperCase() === preset.hex;
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      aria-pressed={selected}
                      aria-label={ar ? preset.nameAr : preset.nameEn}
                      title={ar ? preset.nameAr : preset.nameEn}
                      onClick={() => {
                        setBg(preset.hex);
                        setSaved(null);
                      }}
                      className={`h-[34px] w-full rounded-[10px] border ${
                        selected
                          ? "border-[#1C1917] ring-2 ring-[#1C1917] ring-offset-2 ring-offset-white"
                          : "border-[#EAE4DC]"
                      }`}
                      style={{ background: preset.hex }}
                    />
                  );
                })}
              </div>
              <BrandColorPicker value={bg} onChange={setBg} label={t.bgCustom} presets={false} />

              {/* one idea: this background starts as the brand colour, and the
                  page says so the moment it stops being that colour */}
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-relaxed text-[#8C8780]">
                {bg.toUpperCase() === shop.brandColor.toUpperCase() ? (
                  <span>{t.brandSame}</span>
                ) : (
                  <>
                    <span>{t.brandDifferent(shop.brandColor.toUpperCase())}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setBg(shop.brandColor);
                        setSaved(null);
                      }}
                      className="font-medium text-[#A8532A] underline underline-offset-2"
                    >
                      {t.useBrand}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* text: two choices, so nobody has to hunt for a colour */}
            <div>
              <p className="block text-[14px] font-medium mb-1.5">{t.textTitle}</p>
              <div className="flex gap-2">
                {[
                  { hex: "#FFFFFF", label: t.textLight },
                  { hex: "#1C1917", label: t.textDark },
                ].map((option) => {
                  const selected = fg.toUpperCase() === option.hex;
                  return (
                    <button
                      key={option.hex}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setFg(option.hex);
                        setSaved(null);
                      }}
                      className={`flex-1 h-[46px] rounded-[12px] border flex items-center justify-center gap-2 text-[14px] font-medium ${
                        selected
                          ? "border-[#1C1917] bg-[#1C1917] text-white"
                          : "border-[#EAE4DC] bg-[#FBF8F4] text-[#1C1917]"
                      }`}
                    >
                      <span
                        className="h-[16px] w-[16px] rounded-full border border-black/15"
                        style={{ background: option.hex }}
                      />
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <p
                className={`mt-2 text-[12.5px] leading-relaxed ${
                  ratio < 4.5 ? "text-[#C0362C] font-medium" : "text-[#8C8780]"
                }`}
              >
                {ratio < 4.5 ? t.contrastLow : t.contrastOk(ratio)}
              </p>
            </div>

            {/* the small labels */}
            <div>
              <p className="block text-[14px] font-medium mb-1.5">{t.accentTitle}</p>
              <div className="grid grid-cols-10 gap-1.5 mb-2.5">
                {CARD_ACCENT_PRESETS.map((hex) => {
                  const selected = label.toUpperCase() === hex;
                  return (
                    <button
                      key={hex}
                      type="button"
                      aria-pressed={selected}
                      aria-label={hex}
                      onClick={() => {
                        setLabel(hex);
                        setSaved(null);
                      }}
                      className={`h-[28px] w-full rounded-full border ${
                        selected
                          ? "border-[#1C1917] ring-2 ring-[#1C1917] ring-offset-1"
                          : "border-[#EAE4DC]"
                      }`}
                      style={{ background: hex }}
                    />
                  );
                })}
              </div>
              <BrandColorPicker value={label} onChange={setLabel} label={t.accentCustom} presets={false} />
              <p className="text-[12.5px] leading-relaxed text-[#8C8780] mt-1.5">{t.accentHint}</p>
            </div>
          </section>

          <section className="rounded-[18px] border border-[#EAE4DC] bg-white p-5 space-y-3">
            <h2 className="text-[15px] font-semibold text-[#1C1917]">{t.stripTitle}</h2>
            <p className="text-[12.5px] leading-relaxed text-[#8C8780]">{t.stripHint}</p>

            <div className="flex items-center gap-2 flex-wrap">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void uploadStrip(file);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="h-[44px] px-4 rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] text-[14px] font-medium text-[#1C1917] disabled:opacity-60"
              >
                {uploading ? t.stripUploading : stripUrl ? t.stripReplace : t.stripUpload}
              </button>
              {stripUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setStripUrl(null);
                    setSaved(null);
                  }}
                  className="h-[44px] px-3 rounded-[12px] text-[13px] font-medium text-[#57534E] underline underline-offset-4"
                >
                  {t.stripRemove}
                </button>
              )}
            </div>
            <p className="text-[12.5px] text-[#8C8780]">
              {stripUrl ? t.stripUsing : t.stripGenerated}
            </p>
          </section>

          <p className="text-[12px] leading-relaxed text-[#8C8780] lg:hidden">{t.googleNote}</p>

          {/* phone: the save is always on screen */}
          <div className="space-y-3 lg:hidden">{status}</div>
        </div>
      </div>

      <div className="lg:hidden sticky bottom-0 z-20 -mx-5 mt-4 px-5 py-3 bg-[#FBF8F4]/95 backdrop-blur border-t border-[#EAE4DC]">
        {saveButton("w-full")}
      </div>
    </div>
  );
}
