"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandColorPicker } from "@/components/BrandColorPicker";
import { WalletPassPreview } from "@/components/WalletPassPreview";
import { GooglePassPreview } from "@/components/GooglePassPreview";
import { CARD_ACCENT_PRESETS, CARD_BG_PRESETS } from "@/lib/brand-presets";
import { contrastRatio } from "@/lib/color";
import { cardColorFromFile, cardColorFromUrl } from "@/lib/strip-color";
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
    errUnauthorized: "Your session has ended. Sign in again and save.",
    errInvalid: "Check the colours and the image, then save again.",
    errNoShop: "This account has no shop yet. Finish setup first.",
    photoColor: "The background came from your strip photo.",
    usePhotoColor: "Use the photo colour again",
    photoNone: "Upload a strip and the background is taken from it automatically.",
    stripGuide: "375 × 144. Keep the subject in the middle band: the card crops the sides.",
    blockedSave: "Pick a text colour that reads on this background before saving.",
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
    errUnauthorized: "جلستك خلصت. سجّل دخول تاني واحفظ.",
    errInvalid: "اتأكد من الألوان والصورة، وبعدين احفظ تاني.",
    errNoShop: "الحساب ده لسه مفيش له محل. خلّص التجهيز الأول.",
    photoColor: "الخلفية جاية من صورة الشريط.",
    usePhotoColor: "رجّع لون الصورة",
    photoNone: "ارفع شريط والخلفية هتتاخد منه أوتوماتيك.",
    stripGuide: "المقاس 375 عرض و 144 ارتفاع. سيب الموضوع في نص الصورة: الكارت بيقص الجناب.",
    blockedSave: "اختار لون نص يتقري على الخلفية دي قبل الحفظ.",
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
  // What the strip's own picture says the background should be, kept so the
  // owner can come back to it after trying a colour by hand.
  const [photoColor, setPhotoColor] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const ratio = contrastRatio(bg, fg);
  const blocked = ratio < 4.5;

  // A strip that is already saved: read its tone once, so "use the photo colour
  // again" works on a card the owner set up before this existed.
  useEffect(() => {
    if (!initial.stripUrl) return;
    let cancelled = false;
    void cardColorFromUrl(initial.stripUrl).then((derived) => {
      if (!cancelled && derived) setPhotoColor(derived);
    });
    return () => {
      cancelled = true;
    };
  }, [initial.stripUrl]);

  async function uploadStrip(file: File) {
    setError(null);
    setSaved(null);
    setUploading(true);
    try {
      // The colour comes off the picture the moment it is picked, so the card
      // answers the file itself and not the upload.
      const derived = await cardColorFromFile(file);
      if (derived) {
        setPhotoColor(derived);
        setBg(derived);
      }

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
        code?: string;
      };
      if (!res.ok || !data.ok) {
        // The server answers in its own words; the page says it in the reader's.
        setError(
          data.code === "unauthorized"
            ? t.errUnauthorized
            : data.code === "invalid" || data.code === "bad_body"
            ? t.errInvalid
            : data.code === "no_shop"
            ? t.errNoShop
            : t.saveFailed
        );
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
      disabled={saving || blocked}
      className={`h-[52px] rounded-[16px] bg-[#1C1917] text-white text-[16px] font-semibold disabled:opacity-60 ${extra}`}
    >
      {saving ? t.saving : t.save}
    </button>
  );

  return (
    <div dir={ar ? "rtl" : "ltr"} className="space-y-6">
      {/* The card is the page. Everything else is a control for it. */}
      <section className="rounded-[22px] border border-[#E4E7EB] bg-white p-5 md:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-[24px] md:text-[30px] font-bold tracking-[-0.02em] text-[#1C1917]">
            {t.previewTitle}
          </h2>
          <span className="text-[12.5px] text-[#8A817A]">{t.sampleNote}</span>
        </div>

        {/* The cards sit on their own grey stage: a white Google code band on a
            white panel reads as a card that stops halfway. */}
        <div className="mt-6 rounded-[16px] bg-[#F1F3F5] p-4 md:p-6 grid gap-8 md:grid-cols-2 items-start">
          <div className="mx-auto w-full max-w-[280px]">
            <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-wide text-[#8A817A]">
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
          <div className="mx-auto w-full max-w-[280px]">
            <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-wide text-[#8A817A]">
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

        <p className="mt-6 text-[12.5px] leading-relaxed text-[#8A817A]">{t.previewHint}</p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-[#8A817A]">{t.googleNote}</p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        {/* ---- colours ---- */}
        <section className="rounded-[20px] border border-[#E4E7EB] bg-white p-5 md:p-6 space-y-5">
          <h2 className="font-display text-[19px] font-bold text-[#1C1917]">{t.colorsTitle}</h2>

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

            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-relaxed text-[#8A817A]">
              {photoColor ? (
                <>
                  <span>
                    {t.photoColor}
                    {bg.toUpperCase() !== photoColor.toUpperCase() ? "" : ""}
                  </span>
                  {bg.toUpperCase() !== photoColor.toUpperCase() && (
                    <button
                      type="button"
                      onClick={() => {
                        setBg(photoColor);
                        setSaved(null);
                      }}
                      className="font-medium text-[#A8532A] underline underline-offset-2"
                    >
                      {t.usePhotoColor}
                    </button>
                  )}
                </>
              ) : (
                <span>{t.photoNone}</span>
              )}
            </div>
          </div>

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
                blocked ? "text-[#C0362C] font-medium" : "text-[#8A817A]"
              }`}
            >
              {blocked ? t.contrastLow : t.contrastOk(ratio)}
            </p>
          </div>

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
            <p className="text-[12.5px] leading-relaxed text-[#8A817A] mt-1.5">{t.accentHint}</p>
          </div>
        </section>

        {/* ---- the strip ---- */}
        <section className="rounded-[20px] border border-[#E4E7EB] bg-white p-5 md:p-6 space-y-3">
          <h2 className="font-display text-[19px] font-bold text-[#1C1917]">{t.stripTitle}</h2>
          <p className="text-[12.5px] leading-relaxed text-[#8A817A]">{t.stripHint}</p>

          {/* the shape the card will cut out of the picture */}
          <div className="relative overflow-hidden rounded-[12px] border border-dashed border-[#D6D0C8] bg-[#F1F3F5] aspect-[375/144]">
            {stripUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={stripUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-[12px] font-medium text-[#A8A29E]">
                <bdi dir="ltr">375 × 144</bdi>
              </div>
            )}
            <span className="pointer-events-none absolute inset-y-0 start-1/4 w-px bg-white/70" />
            <span className="pointer-events-none absolute inset-y-0 end-1/4 w-px bg-white/70" />
          </div>
          <p className="text-[12px] leading-relaxed text-[#8A817A]">{t.stripGuide}</p>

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
          <p className="text-[12.5px] text-[#8A817A]">
            {stripUrl ? t.stripUsing : t.stripGenerated}
          </p>
          <p className="rounded-[14px] bg-[#FFF7ED] px-4 py-3 text-[12.5px] leading-relaxed text-[#8A5A2B]">
            {t.liveNote}
          </p>
        </section>
      </div>

      {/* save */}
      <div className="rounded-[20px] border border-[#E4E7EB] bg-white p-5 md:p-6">
        <div className="space-y-2">
          {status}
          {blocked && (
            <p className="text-[12.5px] font-medium text-[#C0362C]">{t.blockedSave}</p>
          )}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <p className="text-[13px] text-[#57534E]">
              {t.fromSettings}{" "}
              <a href="/app/programs" className="font-medium text-[#A8532A] underline underline-offset-2">
                {t.openSettings}
              </a>
            </p>
            {saveButton("w-full md:w-auto md:px-8")}
          </div>
        </div>
      </div>
    </div>
  );
}
