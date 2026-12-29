"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandColorPicker } from "@/components/BrandColorPicker";
import { WalletPassPreview } from "@/components/WalletPassPreview";
import { GooglePassPreview } from "@/components/GooglePassPreview";
import { CARD_ACCENT_PRESETS, CARD_BG_PRESETS } from "@/lib/brand-presets";
import { contrastRatio } from "@/lib/color";
import { cardColorFromFile, cardColorFromUrl } from "@/lib/strip-color";
import { cropStyle, FULL_STRIP, type StripCrop } from "@/lib/wallet-card";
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
    /** The part of the picture the card shows. */
    stripCrop?: StripCrop;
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
    controlsTitle: "Card design",
    stickyHint: "The card follows every change here, before you save.",
    platformApple: "Apple Wallet",
    platformGoogle: "Google Wallet",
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
    frameHint: "Drag the picture to move it inside the frame, and zoom until it sits the way you want.",
    frameZoom: "Zoom",
    frameGoogle: "Google shows this part",
    frameInsetTitle: "What each card shows",
    frameReset: "Reset framing",
    stripUpload: "Upload an image",
    stripReplace: "Replace the image",
    stripRemove: "Use the drawn strip",
    stripUploading: "Uploading…",
    stripFailed: "The image did not upload. Try a PNG or JPG under 2 MB.",
    stripUsing: "Using the image you uploaded.",
    stripGenerated: "Using the drawn strip.",
    save: "Save",
    savedShort: "Saved",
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
    controlsTitle: "تصميم الكارت",
    stickyHint: "الكارت بيتحرك مع كل تغيير هنا، قبل الحفظ.",
    platformApple: "Apple Wallet",
    platformGoogle: "Google Wallet",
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
    frameHint: "اسحب الصورة تحرّكها جوّه الإطار، وكبّرها لحد ما تظبط زي ما تحب.",
    frameZoom: "تكبير",
    frameGoogle: "جوجل بيوري الجزء ده",
    frameInsetTitle: "الكارت بيوري إيه",
    frameReset: "رجّع التأطير",
    stripUpload: "ارفع صورة",
    stripReplace: "غيّر الصورة",
    stripRemove: "استخدم الشريط المرسوم",
    stripUploading: "بنرفع…",
    stripFailed: "الصورة ما اترفعتش. جرّب PNG أو JPG أقل من ٢ ميجا.",
    stripUsing: "بنستخدم الصورة اللي رفعتها.",
    stripGenerated: "بنستخدم الشريط المرسوم.",
    save: "حفظ",
    savedShort: "محفوظ",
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
  // Which point of the strip stays in frame, and how close it is. Centre and 1x
  // until the owner drags or zooms, which is how the picture sat before.
  const startCrop = initial.stripCrop ?? FULL_STRIP;
  const startInset = 1 - startCrop.width / 100;
  const [stripFocus, setStripFocus] = useState({
    x: startInset > 0.01 ? startCrop.left / startInset : 50,
    y: startInset > 0.01 ? startCrop.top / startInset : 50,
  });
  const [stripZoom, setStripZoom] = useState(100 / startCrop.width);
  // The strip's window, from the two numbers the tool holds. A zoom and a
  // focus point describe the same window the card draws: a window 100/zoom
  // wide, its corner pulled in by the focus point.
  const cropNow = {
    left: stripFocus.x * (1 - 1 / stripZoom),
    top: stripFocus.y * (1 - 1 / stripZoom),
    width: 100 / stripZoom,
  };
  const drag = useRef<{ x: number; y: number; fx: number; fy: number; w: number; h: number } | null>(
    null
  );
  // Which wallet the preview shows. Apple first, because its card is the one
  // the colours and the strip actually belong to.
  const [platform, setPlatform] = useState<"apple" | "google">("apple");

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const ratio = contrastRatio(bg, fg);
  const blocked = ratio < 4.5;
  // Anything different from what the shop has saved? The Save control is only
  // live when there is something to save, so the owner can see the state.
  const dirty =
    bg !== initial.bg ||
    fg !== initial.fg ||
    label !== initial.label ||
    stripUrl !== initial.stripUrl ||
    stripFocus.x !== (startInset > 0.01 ? startCrop.left / startInset : 50) ||
    stripFocus.y !== (startInset > 0.01 ? startCrop.top / startInset : 50) ||
    stripZoom !== 100 / startCrop.width;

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
          strip_focus_x: stripFocus.x,
          strip_focus_y: stripFocus.y,
          strip_zoom: stripZoom,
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

  // One Save, styled like every other primary button in the app.
  const saveButton = (extra: string) => (
    <button
      type="button"
      onClick={() => void save()}
      disabled={saving || blocked || !dirty}
      className={`h-[44px] rounded-[14px] text-[15px] font-semibold transition-colors ${
        dirty && !saving && !blocked
          ? "bg-[#A8532A] hover:bg-[#934621] text-white cursor-pointer"
          : "bg-[#F1ECE6] text-[#8A817A] cursor-not-allowed"
      } ${extra}`}
    >
      {saving ? t.saving : dirty ? t.save : t.savedShort}
    </button>
  );

  return (
    <div dir={ar ? "rtl" : "ltr"}>
      {/* One Save, in a bar that stays put: reachable at the top of the page and
          while scrolling on a phone, instead of one here and one at the end. */}
      <div className="sticky top-0 z-20 -mx-4 mb-4 flex items-center justify-between gap-3 border-b border-[#EFE9E1] bg-[#FBF8F4]/95 px-4 py-2 backdrop-blur-sm">
        <span className="text-[13px] font-semibold text-[#8A817A]">{t.controlsTitle}</span>
        {saveButton("px-5")}
      </div>

      <div className="mb-5">
        <div className="max-w-[56ch]">
          <h1 className="font-display text-[22px] md:text-[26px] font-bold tracking-[-0.02em] text-[#1C1917]">
            {t.controlsTitle}
          </h1>
          <p className="mt-1 text-[13px] leading-relaxed text-[#8A817A]">{t.intro}</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)] lg:items-start">
        {/* ---- controls: everything that changes the card ---- */}
        <div className="order-2 space-y-4 lg:order-1">
          <section className="rounded-[20px] border border-[#E4E7EB] bg-white p-5">
            <h2 className="font-display text-[16px] font-bold text-[#1C1917]">{t.colorsTitle}</h2>

            <div className="mt-4">
              <p className="mb-2 text-[13.5px] font-medium text-[#1C1917]">{t.bgLabel}</p>
              <div className="mb-3 grid grid-cols-8 gap-2">
                {CARD_BG_PRESETS.map((preset) => {
                  const selected = bg.toUpperCase() === preset.hex;
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      aria-pressed={selected}
                      aria-label={preset.hex}
                      onClick={() => {
                        setBg(preset.hex);
                        setSaved(null);
                      }}
                      className={`aspect-square w-full rounded-full border ${
                        selected
                          ? "border-[#1C1917] ring-2 ring-[#1C1917] ring-offset-2"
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
                    <span>{t.photoColor}</span>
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

            <div className="mt-5 border-t border-[#F0EDE8] pt-4">
              <p className="mb-2 text-[13.5px] font-medium text-[#1C1917]">{t.textTitle}</p>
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
                      className={`flex h-[44px] flex-1 items-center justify-center gap-2 rounded-[12px] border text-[13.5px] font-medium ${
                        selected
                          ? "border-[#1C1917] bg-[#1C1917] text-white"
                          : "border-[#EAE4DC] bg-[#FBF8F4] text-[#1C1917]"
                      }`}
                    >
                      <span
                        className="h-[15px] w-[15px] rounded-full border border-black/15"
                        style={{ background: option.hex }}
                      />
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <p
                className={`mt-2 text-[12.5px] leading-relaxed ${
                  blocked ? "font-medium text-[#C0362C]" : "text-[#8A817A]"
                }`}
              >
                {blocked ? t.contrastLow : t.contrastOk(ratio)}
              </p>
            </div>

            <div className="mt-5 border-t border-[#F0EDE8] pt-4">
              <p className="mb-2 text-[13.5px] font-medium text-[#1C1917]">{t.accentTitle}</p>
              <div className="mb-3 grid grid-cols-10 gap-1.5">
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
                      className={`h-[26px] w-full rounded-full border ${
                        selected
                          ? "border-[#1C1917] ring-2 ring-[#1C1917] ring-offset-1"
                          : "border-[#EAE4DC]"
                      }`}
                      style={{ background: hex }}
                    />
                  );
                })}
              </div>
              <BrandColorPicker
                value={label}
                onChange={setLabel}
                label={t.accentCustom}
                presets={false}
              />
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#8A817A]">{t.accentHint}</p>
            </div>
          </section>

          <section className="rounded-[20px] border border-[#E4E7EB] bg-white p-5">
            <h2 className="font-display text-[16px] font-bold text-[#1C1917]">{t.stripTitle}</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[#8A817A]">{t.stripHint}</p>

            <div
              className={`relative mt-3 aspect-[375/144] overflow-hidden rounded-[12px] border border-dashed border-[#D6D0C8] bg-[#F1F3F5] ${
                stripUrl ? "cursor-grab touch-none active:cursor-grabbing" : ""
              }`}
              onPointerDown={(e) => {
                if (!stripUrl) return;
                const r = e.currentTarget.getBoundingClientRect();
                drag.current = {
                  x: e.clientX,
                  y: e.clientY,
                  fx: stripFocus.x,
                  fy: stripFocus.y,
                  w: r.width || 1,
                  h: r.height || 1,
                };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d) return;
                // Dragging the picture right moves the frame left over it.
                const dx = ((e.clientX - d.x) / d.w) * 100;
                const dy = ((e.clientY - d.y) / d.h) * 100;
                const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n * 10) / 10));
                setStripFocus({ x: clamp(d.fx - dx), y: clamp(d.fy - dy) });
              }}
              onPointerUp={() => {
                drag.current = null;
              }}
              onPointerCancel={() => {
                drag.current = null;
              }}
            >
              {stripUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={stripUrl}
                  alt=""
                  draggable={false}
                  className="h-full w-full select-none"
                  style={cropStyle(cropNow)}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-[12px] font-medium text-[#A8A29E]">
                  <bdi dir="ltr">375 × 144</bdi>
                </div>
              )}
              <span className="pointer-events-none absolute inset-y-0 start-1/4 w-px bg-white/70" />
              <span className="pointer-events-none absolute inset-y-0 end-1/4 w-px bg-white/70" />
              {/* Google's hero band is 375 x 170 on its card, so the same picture
                  lands differently there. The dashed box is the part Google will
                  show, drawn inside the Apple frame so both are visible at once. */}
              {stripUrl && (
                <span
                  className="pointer-events-none absolute inset-y-0 rounded-[3px] border border-dashed border-white/90"
                  style={{
                    // Centred on the frame, both edges drawn explicitly so it
                    // reads the same in Arabic and English.
                    left: `${((1 - (144 * (375 / 170)) / 375) / 2) * 100}%`,
                    right: `${((1 - (144 * (375 / 170)) / 375) / 2) * 100}%`,
                  }}
                  aria-hidden
                />
              )}
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-[#8A817A]">{t.stripGuide}</p>

            {stripUrl && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div>
                  <div className="mb-1 text-[11px] font-medium text-[#8A817A]">Apple Wallet</div>
                  <div className="aspect-[375/144] overflow-hidden rounded-[8px] border border-[#E4E7EB]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={stripUrl}
                      alt=""
                      className="h-full w-full"
                      style={cropStyle(cropNow)}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-1 text-[11px] font-medium text-[#8A817A]">{t.frameGoogle}</div>
                  <div className="aspect-[375/170] overflow-hidden rounded-[8px] border border-dashed border-[#D6D0C8]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={stripUrl}
                      alt=""
                      className="h-full w-full"
                      style={cropStyle(cropNow)}
                    />
                  </div>
                </div>
              </div>
            )}

            {stripUrl && (
              <div className="mt-3 rounded-[12px] bg-[#FBF8F4] p-3">
                <p className="text-[12px] leading-relaxed text-[#57534E]">{t.frameHint}</p>
                <div className="mt-2 flex items-center gap-3">
                  <span className="shrink-0 text-[12px] font-medium text-[#57534E]">
                    {t.frameZoom}
                  </span>
                  <input
                    type="range"
                    min={0.4}
                    max={3}
                    step={0.05}
                    value={stripZoom}
                    onChange={(e) => setStripZoom(Number(e.target.value))}
                    className="h-1 flex-1 accent-[#A8532A]"
                    aria-label={t.frameZoom}
                  />
                  <span className="w-10 shrink-0 text-end text-[12px] tabular-nums text-[#8A817A]">
                    {stripZoom.toFixed(2)}×
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setStripFocus({ x: 50, y: 50 });
                      setStripZoom(1);
                    }}
                    className="shrink-0 rounded-[10px] border border-[#EAE4DC] bg-white px-3 py-1.5 text-[12px] font-medium text-[#1C1917]"
                  >
                    {t.frameReset}
                  </button>
                </div>
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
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
                className="h-[44px] rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] px-4 text-[13.5px] font-medium text-[#1C1917] disabled:opacity-60"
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
                  className="h-[44px] px-3 text-[13px] font-medium text-[#57534E] underline underline-offset-4"
                >
                  {t.stripRemove}
                </button>
              )}
            </div>
            <p className="mt-2 text-[12.5px] text-[#8A817A]">
              {stripUrl ? t.stripUsing : t.stripGenerated}
            </p>
          </section>

          <div className="rounded-[20px] border border-[#E4E7EB] bg-white p-5">
            <div className="space-y-2">
              {status}
              {blocked && <p className="text-[12.5px] font-medium text-[#C0362C]">{t.blockedSave}</p>}
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <p className="text-[12.5px] text-[#57534E]">
                  {t.fromSettings}{" "}
                  <a
                    href="/app/programs"
                    className="font-medium text-[#A8532A] underline underline-offset-2"
                  >
                    {t.openSettings}
                  </a>
                </p>

              </div>
            </div>
          </div>
        </div>

        {/* ---- the card: pinned beside the controls ---- */}
        <aside className="order-1 lg:order-2 lg:sticky lg:top-6">
          <div className="rounded-[22px] border border-[#E4E7EB] bg-white p-4">
            <div className="flex items-center gap-1 rounded-[12px] bg-[#F4F1EC] p-1">
              {(
                [
                  { key: "apple", label: t.platformApple },
                  { key: "google", label: t.platformGoogle },
                ] as const
              ).map((option) => (
                <button
                  key={option.key}
                  type="button"
                  aria-pressed={platform === option.key}
                  onClick={() => setPlatform(option.key)}
                  className={`h-[36px] flex-1 rounded-[10px] text-[13px] font-semibold transition-colors ${
                    platform === option.key
                      ? "bg-white text-[#1C1917] shadow-[0_1px_2px_rgba(28,25,23,.08)]"
                      : "text-[#78716C]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="mt-4 rounded-[16px] bg-[#F1F3F5] p-4">
              <div className="mx-auto w-full max-w-[300px]">
                {platform === "apple" ? (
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
                    stripCrop={cropNow}
                    qrSvg={preview.qrSvg}
                    code={preview.code}
                  />
                ) : (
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
                    stripCrop={cropNow}
                    qrSvg={preview.qrSvg}
                  />
                )}
              </div>
            </div>

            <p className="mt-3 text-[12px] leading-relaxed text-[#8A817A]">{t.stickyHint}</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[#A8A29E]">{t.sampleNote}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
