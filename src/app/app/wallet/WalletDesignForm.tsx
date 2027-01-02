"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandColorPicker } from "@/components/BrandColorPicker";
import { WalletPassPreview } from "@/components/WalletPassPreview";
import { GooglePassPreview } from "@/components/GooglePassPreview";
import { CARD_ACCENT_PRESETS, CARD_BG_PRESETS } from "@/lib/brand-presets";
import { contrastRatio, textOnBrand } from "@/lib/color";
import { cardColorFromFile, cardColorFromUrl } from "@/lib/strip-color";
import { detectLogoCircleBg } from "@/lib/logo-circle";
import { prepareImageForUpload } from "@/lib/prepare-image-upload";
import { cropBandStyle, FULL_STRIP, GOOGLE_HERO_ASPECT, STRIP_ASPECT, type StripCrop } from "@/lib/wallet-card";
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
    walletLogoUrl?: string | null;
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
    /** True when the shop has no members yet and the balance is a sample. */
    isSample?: boolean;
  };
  walletTest?: {
    appleHref: string | null;
    googleHref: string | null;
    cardHref: string | null;
    joinHref: string;
  };
}

/** The eight grips on the window: four corners, four edges, kept flush inside the box. */
const CROP_HANDLES: { mode: string; cls: string; pos: React.CSSProperties }[] = [
  { mode: "nw", cls: "cursor-nwse-resize", pos: { left: -2, top: -2 } },
  { mode: "n", cls: "cursor-ns-resize", pos: { left: "calc(50% - 6px)", top: -2 } },
  { mode: "ne", cls: "cursor-nesw-resize", pos: { right: -2, top: -2 } },
  { mode: "e", cls: "cursor-ew-resize", pos: { right: -2, top: "calc(50% - 6px)" } },
  { mode: "se", cls: "cursor-nwse-resize", pos: { right: -2, bottom: -2 } },
  { mode: "s", cls: "cursor-ns-resize", pos: { left: "calc(50% - 6px)", bottom: -2 } },
  { mode: "sw", cls: "cursor-nesw-resize", pos: { left: -2, bottom: -2 } },
  { mode: "w", cls: "cursor-ew-resize", pos: { left: -2, top: "calc(50% - 6px)" } },
];

const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * The window as the card reads it, from the window over the picture.
 *
 * The editor works in fractions of the picture because that is what the owner
 * is pointing at. The card works in percentages of its own strip frame,
 * because that is what it draws. Cover-fitting the picture into the frame is
 * the bridge between the two, and it needs the picture's own shape.
 */
function cropToFrame(c: { x: number; y: number; w: number }, ai: number): StripCrop {
  const af = STRIP_ASPECT;
  const coverW = ai >= af ? ai / af : 1;
  const coverH = coverW / ai;
  const offX = (1 - coverW) / 2;
  const offY = (1 / af - coverH) / 2;
  return {
    left: r2((offX + c.x * coverW) * 100),
    top: r2((offY + c.y * coverH) * af * 100),
    width: r2(c.w * coverW * 100),
  };
}

/** The window over the picture, from what the card saved. */
function frameToCrop(p: StripCrop, ai: number) {
  const af = STRIP_ASPECT;
  const coverW = ai >= af ? ai / af : 1;
  const coverH = coverW / ai;
  const offX = (1 - coverW) / 2;
  const offY = (1 / af - coverH) / 2;
  return {
    x: (p.left / 100 - offX) / coverW,
    y: (p.top / 100 / af - offY) / coverH,
    w: p.width / 100 / coverW,
  };
}

/**
 * Keep any crop window inside valid bounds — from a tight zoomed-in crop up to
 * the full "contain" window where the whole image fits inside the strip frame
 * with card-colour margins on the sides or top/bottom.
 */
function clampCrop(c: { x: number; y: number; w: number }, ai: number) {
  const coverW = Math.min(1, STRIP_ASPECT / ai);
  const containW = Math.max(1, STRIP_ASPECT / ai);
  const minW = Math.min(coverW, Math.max(0.05, coverW * 0.12));
  const w = Math.min(containW, Math.max(minW, c.w));
  const h = (w * ai) / STRIP_ASPECT;
  const minX = Math.min(0, 1 - w);
  const maxX = Math.max(0, 1 - w);
  const minY = Math.min(0, 1 - h);
  const maxY = Math.max(0, 1 - h);
  const x = Math.min(maxX, Math.max(minX, c.x));
  const y = Math.min(maxY, Math.max(minY, c.y));
  return { x, y, w };
}

/**
 * One drag on the window. The window keeps the strip's shape whatever it is
 * dragged by, so a corner pulled sideways changes its height too, and it never
 * leaves the picture: every edge stops strictly at the picture's own edge.
 */
function resizeCrop(
  rect: { l: number; t: number; w: number },
  mode: string,
  dx: number,
  dy: number,
  dW: number,
  dH: number
) {
  const af = STRIP_ASPECT;
  const maxFitW = Math.min(dW, dH * af);
  const minW = Math.min(maxFitW, Math.max(24, maxFitW * 0.12));
  const h0 = rect.w / af;

  if (mode === "move") {
    const w = Math.min(maxFitW, Math.max(minW, rect.w));
    const h = w / af;
    const l = Math.min(Math.max(0, dW - w), Math.max(0, rect.l + dx));
    const t = Math.min(Math.max(0, dH - h), Math.max(0, rect.t + dy));
    return { l, t, w };
  }

  const west = mode.includes("w");
  const east = mode.includes("e");
  const north = mode.includes("n");
  const south = mode.includes("s");

  let w = rect.w;
  if (east) w = rect.w + dx;
  else if (west) w = rect.w - dx;
  else w = (h0 + (south ? dy : -dy)) * af;

  const ax = west ? rect.l + rect.w : east ? rect.l : rect.l + rect.w / 2;
  const ay = north ? rect.t + h0 : south ? rect.t : rect.t + h0 / 2;

  // Keep the opposite anchor fixed AND stop strictly at the image edges.
  const maxWByX = west ? ax : east ? dW - ax : 2 * Math.min(ax, dW - ax);
  const maxWByY = north
    ? ay * af
    : south
      ? (dH - ay) * af
      : 2 * Math.min(ay, dH - ay) * af;
  w = Math.max(minW, Math.min(w, maxFitW, maxWByX, maxWByY));
  const h = w / af;

  let l = west ? ax - w : east ? ax : ax - w / 2;
  let t = north ? ay - h : south ? ay : ay - h / 2;
  l = Math.min(Math.max(0, dW - w), Math.max(0, l));
  t = Math.min(Math.max(0, dH - h), Math.max(0, t));
  return { l, t, w };
}

const copy = {
  en: {
    intro:
      "Customize the colours and cover photo for the pass customers save in their mobile wallet, and preview both platforms below.",
    controlsTitle: "Pass appearance",
    stickyLabel: "Save changes",
    stickyHint: "The card follows every change here, before you save.",
    platformApple: "Apple Wallet",
    platformGoogle: "Google Wallet",
    previewTitle: "Preview",
    previewHint: "Both cards are drawn from the same values, so they change together.",
    sampleBadge: "Example preview",
    sampleNote: "Example preview — counts shown are sample values.",
    liveMemberNote: (name: string) => `Live preview for ${name}`,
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
    stripTitle: "Card picture",
    stripHint:
      "Full-bleed strip edge to edge under the header (375 × 144). Leave it empty and the strip stays clean on the card colour.",
    frameHint: "Drag the picture to move it inside the frame, and zoom until it sits the way you want.",
    frameZoom: "Zoom",
    cropHint:
      "The whole picture is here. Drag the corners to choose how much of it shows, and drag inside the box to choose which part. What is inside the box is what the card shows.",
    cropBox: "What the card shows",
    cropWhole: "Fit the whole picture",
    wholeBadge: "Whole picture",
    wholeHint: "The entire picture fits inside the card on your card colour. Drag the slider right or pick \"Crop part of image\" to zoom in and crop.",
    zoomWhole: "Full",
    frameGoogle: "Google shows this part",
    frameInsetTitle: "What each card shows",
    frameReset: "Crop part of image",
    stripUpload: "Upload a picture",
    stripReplace: "Replace the picture",
    stripRemove: "Remove the picture",
    stripUploading: "Uploading…",
    stripFailed: "Could not upload this image. Try a JPG, PNG, or WebP photo.",
    stripUsing: "Using the image you uploaded.",
    stripGenerated: "No picture uploaded — the strip stays empty on the card colour.",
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
    photoColor: "The background came from your picture.",
    usePhotoColor: "Use the photo colour again",
    photoNone: "Upload a picture and the background is taken from it automatically.",
    stripGuide: "375 × 144 full-bleed edge to edge under the header. The box above matches that exact shape.",
    blockedSave: "Pick a text colour that reads on this background before saving.",
    walletLogoTitle: "Google Wallet logo",
    walletLogoHint:
      "Google crops logos into a circle. We auto-fit your logo with safe margins (transparent logos fill with the card colour).",
    walletLogoUpload: "Upload separate circle logo",
    walletLogoReplace: "Replace circle logo",
    walletLogoReset: "Use card logo",
    walletLogoCustom: "Using a custom circular logo for Google Wallet.",
    walletLogoAuto: "Auto-fitted from your main card logo.",
    walletLogoPreview: "How Google shows it",
    walletLogoUploading: "Uploading…",
    walletLogoFailed: "Could not upload this logo. Try a JPG, PNG, WebP, or SVG file.",
    testOnPhone: "Test on your phone",
    testApple: "Add to Apple Wallet",
    testGoogle: "Add to Google Wallet",
    testSaveFirst: "Save your changes first so the pass uses them.",
    testNoCustomer: "Join as your first test customer to test Apple & Google Wallet passes",
  },
  ar: {
    intro:
      "ظبّط ألوان وصورة الكارت اللي العميل بيحتفظ بيه في محفظة موبايله، وجرّبه على أبل وجوجل من تحت.",
    controlsTitle: "مظهر الكارت",
    stickyLabel: "حفظ التغييرات",
    stickyHint: "الكارت بيتحرك مع كل تغيير هنا، قبل الحفظ.",
    platformApple: "Apple Wallet",
    platformGoogle: "Google Wallet",
    previewTitle: "المعاينة",
    previewHint: "الكارتين مرسومين من نفس القيم، فبيتغيروا مع بعض.",
    sampleBadge: "معاينة تجريبية",
    sampleNote: "معاينة تجريبية — الأرقام دي مثال.",
    liveMemberNote: (name: string) => `معاينة حقيقية لكارت ${name}`,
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
    stripTitle: "صورة الكارت",
    stripHint:
      "صورة الشريط بعرض الكارت بالكامل تحت الهيدر (375 × 144) بدون حواف أو دوران. لو سبتها فاضية الشريط بيفضل فاضي على لون الكارت.",
    frameHint: "اسحب الصورة تحرّكها جوّه الإطار، وكبّرها لحد ما تظبط زي ما تحب.",
    frameZoom: "تكبير",
    cropHint:
      "دي الصورة كلها. اسحب الأركان تختار قد إيه منها يبان، واسحب جوّه المربع تختار أنهي جزء. اللي جوّه المربع هو اللي هيبان على الكارت.",
    cropBox: "اللي هيبان على الكارت",
    cropWhole: "الصورة كلها",
    wholeBadge: "الصورة كلها",
    wholeHint: "الصورة كاملة ظاهرة جوه الكارت على لون خلفيتك. اسحب المؤشر يمين أو اختار \"قص جزء من الصورة\" لو عايز تقص جزء منها.",
    zoomWhole: "كاملة",
    frameGoogle: "جوجل بيوري الجزء ده",
    frameInsetTitle: "الكارت بيوري إيه",
    frameReset: "قص جزء من الصورة",
    stripUpload: "ارفع صورة",
    stripReplace: "غيّر الصورة",
    stripRemove: "شيل الصورة",
    stripUploading: "بنرفع…",
    stripFailed: "الصورة ما اترفعتش. جرّب صورة JPG أو PNG أو WebP.",
    stripUsing: "بنستخدم الصورة اللي رفعتها.",
    stripGenerated: "مفيش صورة مرفوعة — الشريط بيفضل فاضي على لون الكارت.",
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
    stripGuide: "المقاس 375 × 144 بعرض الكارت بالكامل تحت الهيدر بدون حواف أو دوران.",
    blockedSave: "اختار لون نص يتقري على الخلفية دي قبل الحفظ.",
    walletLogoTitle: "لوجو محفظة Google (دائري)",
    walletLogoHint:
      "جوجل بتقص اللوجو دايرة. بنظبّطه أوتوماتيك بهامش أمان جوه الدايرة (ولو خلفيته شفافة بتتملّي بلون الكارت).",
    walletLogoUpload: "ارفع لوجو دائري منفصل",
    walletLogoReplace: "غيّر اللوجو الدائري",
    walletLogoReset: "استخدم لوجو الكارت",
    walletLogoCustom: "بتستخدم لوجو دائري مخصص لـ Google Wallet.",
    walletLogoAuto: "متظبط أوتوماتيك من لوجو الكارت الأساسي.",
    walletLogoPreview: "ده شكله في جوجل",
    walletLogoUploading: "بنرفع…",
    walletLogoFailed: "اللوجو ما اترفعش. جرّب ملف JPG أو PNG أو WebP أو SVG.",
    testOnPhone: "جرّبه على موبايلك",
    testApple: "أضف إلى Apple Wallet",
    testGoogle: "أضف إلى Google Wallet",
    testSaveFirst: "احفظ تغييراتك الأول عشان الكارت ياخدها.",
    testNoCustomer: "سجّل كأول عميل تجريبي عشان تختبر كروت Apple وGoogle Wallet",
  },
} as const;

export function WalletDesignForm({
  shop,
  initial,
  defaults,
  preview,
  walletTest,
}: WalletDesignFormProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = copy[lang];
  const ar = lang === "ar";

  useEffect(() => {
    document.title = lang === "ar" ? "كارت المحفظة — سيل" : "Wallet card — Seal";
  }, [lang]);

  const [bg, setBg] = useState(initial.bg);
  const [fg, setFg] = useState(initial.fg);
  const [label, setLabel] = useState(initial.label);
  const [stripUrl, setStripUrl] = useState<string | null>(initial.stripUrl);
  const [walletLogoUrl, setWalletLogoUrl] = useState<string | null>(
    initial.walletLogoUrl ?? null
  );
  const [logoCircleBg, setLogoCircleBg] = useState(initial.bg);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const logoFileRef = useRef<HTMLInputElement | null>(null);
  const effectiveGoogleLogo = walletLogoUrl || shop.logoUrl;
  // What the strip's own picture says the background should be, kept so the
  // owner can come back to it after trying a colour by hand.
  const [photoColor, setPhotoColor] = useState<string | null>(null);
  // The window onto the picture, in fractions of the picture itself: which part
  // of it the card shows. The whole picture is on screen in the editor and this
  // rectangle sits over it, so there is nothing to guess about.
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [crop, setCrop] = useState<{ x: number; y: number; w: number } | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    mode: string;
    x: number;
    y: number;
    rect: { l: number; t: number; w: number };
    startCrop?: { x: number; y: number; w: number };
  } | null>(null);
  // The picture's own shape, until it loads, is assumed to be the frame's.
  const ai = nat ? nat.w / nat.h : STRIP_ASPECT;
  // The widest window inside the picture (cover mode) vs. the window that shows
  // the entire picture centred inside the strip frame (contain / whole mode).
  const coverCropW = Math.min(1, STRIP_ASPECT / ai);
  const containCropW = Math.max(1, STRIP_ASPECT / ai);
  const isWholeMode = Boolean(crop && crop.w > coverCropW + 0.005);
  // What the card will read: percentages of its strip frame.
  const cropNow: StripCrop = crop ? cropToFrame(crop, ai) : initial.stripCrop ?? FULL_STRIP;
  // Which wallet the preview shows. Apple first, because its card is the one
  // the colours and the strip actually belong to.
  const [platform, setPlatform] = useState<"apple" | "google">("apple");

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedKind, setSavedKind] = useState<"ok" | "migration" | null>(null);
  const saved =
    savedKind === "migration"
      ? t.migrationPending
      : savedKind === "ok"
      ? t.saved
      : null;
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
    walletLogoUrl !== (initial.walletLogoUrl ?? null) ||
    Math.abs(cropNow.left - (initial.stripCrop?.left ?? 0)) > 0.05 ||
    Math.abs(cropNow.top - (initial.stripCrop?.top ?? 0)) > 0.05 ||
    Math.abs(cropNow.width - (initial.stripCrop?.width ?? 100)) > 0.05;

  // Keep the circular Google Wallet logo background synced live before saving.
  useEffect(() => {
    let cancelled = false;
    void detectLogoCircleBg(effectiveGoogleLogo, bg).then((resolved) => {
      if (!cancelled) setLogoCircleBg(resolved);
    });
    return () => {
      cancelled = true;
    };
  }, [effectiveGoogleLogo, bg]);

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
    setUploadError(null);
    setSavedKind(null);

    setUploading(true);
    try {
      const prepared = await prepareImageForUpload(file, {
        maxDimension: 2000,
        maxBytes: Math.floor(1.8 * 1024 * 1024),
        allowSvg: false,
      });
      const form = new FormData();
      form.append("file", prepared);
      const res = await fetch("/api/owner/logo", { method: "POST", body: form });
      let data: { url?: string; error?: string } = {};
      try {
        data = (await res.json()) as { url?: string; error?: string };
      } catch {
        data = {};
      }
      if (!res.ok || !data.url) {
        setUploadError(data.error ? `${t.stripFailed} (${data.error})` : t.stripFailed);
        return;
      }

      // Reset framing for the newly uploaded picture so it never inherits the
      // previous picture's aspect ratio or zoom window.
      setNat(null);
      setCrop(null);
      setStripUrl(data.url);

      // Update the card background from the uploaded picture once the upload succeeds.
      const derived = await cardColorFromFile(prepared);
      if (derived) {
        setPhotoColor(derived);
        setBg(derived);
      }
    } catch {
      setUploadError(t.stripFailed);
    } finally {
      setUploading(false);
    }
  }

  async function uploadWalletLogo(file: File) {
    setError(null);
    setLogoUploadError(null);
    setSavedKind(null);

    setUploadingLogo(true);
    try {
      const prepared = await prepareImageForUpload(file, {
        maxDimension: 1024,
        maxBytes: Math.floor(1.8 * 1024 * 1024),
        allowSvg: true,
      });

      // Immediate local preview before upload finishes.
      void detectLogoCircleBg(prepared, bg).then((resolved) => setLogoCircleBg(resolved));

      const form = new FormData();
      form.append("file", prepared);
      const res = await fetch("/api/owner/logo", { method: "POST", body: form });
      let data: { url?: string; error?: string } = {};
      try {
        data = (await res.json()) as { url?: string; error?: string };
      } catch {
        data = {};
      }
      if (!res.ok || !data.url) {
        setLogoUploadError(
          data.error ? `${t.walletLogoFailed} (${data.error})` : t.walletLogoFailed
        );
        return;
      }
      setWalletLogoUrl(data.url);
    } catch {
      setLogoUploadError(t.walletLogoFailed);
    } finally {
      setUploadingLogo(false);
    }
  }

  async function save() {
    setSaving(true);
    setError(null);
    setSavedKind(null);
    try {
      const res = await fetch("/api/owner/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bg_color: bg,
          fg_color: fg,
          label_color: label,
          strip_url: stripUrl,
          wallet_logo_url: walletLogoUrl,
          strip_focus_x: cropNow.left,
          strip_focus_y: cropNow.top,
          strip_zoom: cropNow.width,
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
      setSavedKind(
        data.missing_columns && data.missing_columns.length > 0
          ? "migration"
          : "ok"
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
          : "bg-[#F1ECE6] text-[#57534E] cursor-not-allowed"
      } ${extra}`}
    >
      {saving ? t.saving : dirty ? t.save : t.savedShort}
    </button>
  );

                  // A picture that is already in the browser's cache finishes loading before
  // React attaches onLoad, so the window would never appear. Read the size once
  // the element is mounted as well.
  useEffect(() => {
    const el = photoRef.current;
    if (!el || !el.complete || !el.naturalWidth) return;
    const next = { w: el.naturalWidth, h: el.naturalHeight };
    setNat(next);
    setCrop((c) => c ?? clampCrop(frameToCrop(cropNow, next.w / next.h), next.w / next.h));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stripUrl]);

  /** Start a drag: a corner or edge of the window, or the whole window. */
  function beginDrag(e: React.PointerEvent, mode: string) {
    const stage = stageRef.current;
    if (!stage || !crop) return;
    e.preventDefault();
    e.stopPropagation();
    const r = stage.getBoundingClientRect();
    dragRef.current = {
      mode,
      x: e.clientX,
      y: e.clientY,
      rect: { l: crop.x * r.width, t: crop.y * r.height, w: crop.w * r.width },
      startCrop: { ...crop },
    };
    stage.setPointerCapture(e.pointerId);
  }

  function onStageMove(e: React.PointerEvent) {
    const d = dragRef.current;
    const stage = stageRef.current;
    if (!d || !stage) return;
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    if (d.mode === "pan" && d.startCrop) {
      const h = (d.startCrop.w * ai) / STRIP_ASPECT;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      setCrop(
        clampCrop(
          {
            x: d.startCrop.x - (dx / r.width) * d.startCrop.w,
            y: d.startCrop.y - (dy / r.height) * h,
            w: d.startCrop.w,
          },
          ai
        )
      );
      setSavedKind(null);
      return;
    }
    const next = resizeCrop(d.rect, d.mode, e.clientX - d.x, e.clientY - d.y, r.width, r.height);
    setCrop({ x: next.l / r.width, y: next.t / r.height, w: next.w / r.width });
    setSavedKind(null);
  }

  function endDrag() {
    dragRef.current = null;
  }

  function resetCrop() {
    setCrop(clampCrop(frameToCrop(FULL_STRIP, ai), ai));
    setSavedKind(null);
  }

  /**
   * Zoom all the way out so the entire image fits inside the 375 × 144 strip
   * frame without cropping or distortion, using the card colour for any margins.
   */
  function fitWholePicture() {
    const w = Math.max(1, STRIP_ASPECT / ai);
    const h = (w * ai) / STRIP_ASPECT;
    setCrop(clampCrop({ x: (1 - w) / 2, y: (1 - h) / 2, w }, ai));
    setSavedKind(null);
  }

  return (
    <div dir={ar ? "rtl" : "ltr"}>
      <div className="mb-4">
        <div className="max-w-[56ch]">
          <h2 className="font-display text-[22px] md:text-[26px] font-bold tracking-[-0.02em] text-[#1C1917]">
            {t.controlsTitle}
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-[#57534E]">{t.intro}</p>
        </div>
      </div>

      {/* Save bar stays neatly below the heading instead of covering it. */}
      <div className="sticky top-0 md:top-[47px] z-20 -mx-4 mb-4 border-y border-[#EFE9E1] bg-[#FBF8F4]/95 px-4 py-2 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold text-[#57534E]">{t.stickyLabel}</span>
          {saveButton("px-5")}
        </div>
        {(error || saved || blocked) && (
          <div className="mt-1.5 text-[12.5px]">
            {error && (
              <p className="font-medium text-[#C0362C]" role="alert">
                {error}
              </p>
            )}
            {!error && blocked && (
              <p className="font-medium text-[#C0362C]" role="alert">
                {t.blockedSave}
              </p>
            )}
            {!error && !blocked && saved && (
              <p className="font-medium text-[#2F6B3A]" role="status">
                {saved}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)] lg:items-start">
        {/* ---- controls: everything that changes the card ---- */}
        <div className="order-2 space-y-4 lg:order-1">
          <section className="rounded-[20px] border border-[#EAE4DC] bg-white p-5">
            <h2 className="font-display text-[16px] font-bold text-[#1C1917]">{t.colorsTitle}</h2>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[13.5px] font-medium text-[#1C1917]">{t.bgLabel}</p>
                {(bg.toUpperCase() !== defaults.bg.toUpperCase() ||
                  fg.toUpperCase() !== defaults.fg.toUpperCase() ||
                  label.toUpperCase() !== defaults.label.toUpperCase()) && (
                  <button
                    type="button"
                    onClick={() => {
                      setBg(defaults.bg);
                      setFg(defaults.fg);
                      setLabel(defaults.label);
                      setSavedKind(null);
                    }}
                    className="min-h-[44px] inline-flex items-center px-2 text-[12px] font-medium text-[#A8532A] underline underline-offset-2 cursor-pointer"
                  >
                    {t.resetColors}
                  </button>
                )}
              </div>
              <div className="mb-3 grid grid-cols-5 sm:grid-cols-8 gap-1">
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
                        setSavedKind(null);
                      }}
                      className="min-h-[44px] flex items-center justify-center rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A8532A]"
                    >
                      <span
                        className={`w-7 h-7 rounded-full border ${
                          selected
                            ? "border-[#1C1917] ring-2 ring-[#1C1917] ring-offset-2"
                            : "border-[#EAE4DC]"
                        }`}
                        style={{ background: preset.hex }}
                      />
                    </button>
                  );
                })}
              </div>
              <BrandColorPicker value={bg} onChange={setBg} label={t.bgCustom} presets={false} showHint={false} />
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-relaxed text-[#57534E]">
                {photoColor ? (
                  <>
                    <span>{t.photoColor}</span>
                    {bg.toUpperCase() !== photoColor.toUpperCase() && (
                      <button
                        type="button"
                        onClick={() => {
                          setBg(photoColor);
                          setSavedKind(null);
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
                        setSavedKind(null);
                      }}
                      className={`flex h-[44px] flex-1 items-center justify-center gap-2 rounded-[12px] border text-[13.5px] font-medium ${
                        selected
                          ? "border-[#1C1917] bg-[#1C1917] text-white"
                          : "border-[#EAE4DC] bg-[#FBF8F4] text-[#1C1917]"
                      }`}
                    >
                      <span
                        className={`h-[15px] w-[15px] rounded-full border ${
                          selected && option.hex === "#1C1917"
                            ? "border-white/70"
                            : "border-black/15"
                        }`}
                        style={{ background: option.hex }}
                      />
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <p
                className={`mt-2 text-[12.5px] leading-relaxed ${
                  blocked ? "font-medium text-[#C0362C]" : "text-[#57534E]"
                }`}
              >
                {blocked ? t.contrastLow : t.contrastOk(ratio)}
              </p>
            </div>

            <div className="mt-5 border-t border-[#F0EDE8] pt-4">
              <p className="mb-2 text-[13.5px] font-medium text-[#1C1917]">{t.accentTitle}</p>
              <div className="mb-3 grid grid-cols-5 sm:grid-cols-10 gap-1">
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
                        setSavedKind(null);
                      }}
                      className="min-h-[44px] flex items-center justify-center rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A8532A]"
                    >
                      <span
                        className={`h-6 w-6 rounded-full border ${
                          selected
                            ? "border-[#1C1917] ring-2 ring-[#1C1917] ring-offset-1"
                            : "border-[#EAE4DC]"
                        }`}
                        style={{ background: hex }}
                      />
                    </button>
                  );
                })}
              </div>
              <BrandColorPicker
                value={label}
                onChange={setLabel}
                label={t.accentCustom}
                presets={false}
                showHint={false}
              />
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#57534E]">{t.accentHint}</p>
            </div>
          </section>

          <section className="rounded-[20px] border border-[#EAE4DC] bg-white p-5">
            <h2 className="font-display text-[16px] font-bold text-[#1C1917]">{t.stripTitle}</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[#57534E]">{t.stripHint}</p>

            {stripUrl ? (
              <div className="mt-3">
                {/* The whole picture at its own shape, with the window over it.
                    What sits inside the window is what the card shows, and
                    everything outside it is dimmed so there is nothing to
                    interpret. */}
                <div className="flex justify-center rounded-[12px] border border-[#EAE4DC] bg-[#F4EFE8] p-2">
                  {isWholeMode ? (
                    <div
                      ref={stageRef}
                      className={`relative aspect-[375/144] w-full max-w-[460px] touch-none select-none overflow-hidden rounded-[8px] border border-white/60 ${
                        crop && crop.w < containCropW - 0.01 ? "cursor-grab active:cursor-grabbing" : ""
                      }`}
                      style={{ backgroundColor: bg }}
                      onPointerDown={(e) => {
                        if (crop && crop.w < containCropW - 0.01) beginDrag(e, "pan");
                      }}
                      onPointerMove={onStageMove}
                      onPointerUp={endDrag}
                      onPointerCancel={endDrag}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        ref={photoRef}
                        src={stripUrl}
                        alt=""
                        draggable={false}
                        style={cropBandStyle(cropNow, ai, STRIP_ASPECT)}
                        onLoad={(e) => {
                          const el = e.currentTarget;
                          if (!el.naturalWidth || !el.naturalHeight) return;
                          const next = { w: el.naturalWidth, h: el.naturalHeight };
                          setNat(next);
                          setCrop(
                            (c) =>
                              c ??
                              clampCrop(
                                frameToCrop(cropNow, next.w / next.h),
                                next.w / next.h
                              )
                          );
                        }}
                      />
                      <span className="pointer-events-none absolute top-1.5 start-1.5 whitespace-nowrap rounded-[6px] bg-[#1C1917]/80 px-2 py-[3px] text-[10.5px] font-medium text-white">
                        {t.wholeBadge}
                      </span>
                    </div>
                  ) : (
                    <div
                      ref={stageRef}
                      className="relative touch-none select-none overflow-hidden rounded-[8px]"
                      onPointerMove={onStageMove}
                      onPointerUp={endDrag}
                      onPointerCancel={endDrag}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        ref={photoRef}
                        src={stripUrl}
                        alt=""
                        draggable={false}
                        className="block max-h-[300px] w-auto max-w-full"
                        onLoad={(e) => {
                          const el = e.currentTarget;
                          if (!el.naturalWidth || !el.naturalHeight) return;
                          const next = { w: el.naturalWidth, h: el.naturalHeight };
                          setNat(next);
                          setCrop(
                            (c) =>
                              c ??
                              clampCrop(
                                frameToCrop(cropNow, next.w / next.h),
                                next.w / next.h
                              )
                          );
                        }}
                      />
                      {crop && (
                        <>
                          {(() => {
                            const h = (crop.w * ai) / STRIP_ASPECT;
                            const top = Math.max(0, crop.y);
                            const bottom = Math.max(0, 1 - crop.y - h);
                            const midTop = Math.max(0, Math.min(1, crop.y));
                            const midH = Math.max(0, Math.min(1 - midTop, h));
                            const left = Math.max(0, crop.x);
                            const right = Math.max(0, 1 - crop.x - crop.w);
                            const shade = "rgba(15,15,15,0.55)";
                            return (
                              <>
                                <span className="pointer-events-none absolute inset-x-0 top-0" style={{ height: `${top * 100}%`, background: shade }} />
                                <span className="pointer-events-none absolute inset-x-0 bottom-0" style={{ height: `${bottom * 100}%`, background: shade }} />
                                <span className="pointer-events-none absolute" style={{ top: `${midTop * 100}%`, height: `${midH * 100}%`, left: 0, width: `${left * 100}%`, background: shade }} />
                                <span className="pointer-events-none absolute" style={{ top: `${midTop * 100}%`, height: `${midH * 100}%`, right: 0, width: `${right * 100}%`, background: shade }} />
                              </>
                            );
                          })()}
                          <div
                            className="absolute box-border cursor-move border-2 border-white"
                            style={{
                              left: `${crop.x * 100}%`,
                              top: `${crop.y * 100}%`,
                              width: `${crop.w * 100}%`,
                              aspectRatio: `${STRIP_ASPECT}`,
                            }}
                            onPointerDown={(e) => beginDrag(e, "move")}
                          >
                            <span className="pointer-events-none absolute top-1.5 start-1.5 whitespace-nowrap rounded-[6px] bg-[#1C1917]/80 px-2 py-[3px] text-[10.5px] font-medium text-white">
                              {t.cropBox}
                            </span>
                            {CROP_HANDLES.map((h) => (
                              <span
                                key={h.mode}
                                role="presentation"
                                onPointerDown={(e) => beginDrag(e, h.mode)}
                                className={`absolute rounded-[3px] border border-[#1C1917] bg-white ${h.cls}`}
                                style={{ width: 12, height: 12, ...h.pos }}
                              />
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
                <p className="mt-2 text-[12px] leading-relaxed text-[#57534E]">
                  {isWholeMode ? t.wholeHint : t.cropHint}
                </p>
                {crop && (() => {
                  const hasContainSlack = containCropW > coverCropW + 0.01;
                  const minZoom = hasContainSlack ? coverCropW / containCropW : 1;
                  const rawZoom = coverCropW / Math.max(0.05, crop.w);
                  const sliderValue = Math.min(4, Math.max(minZoom, rawZoom));
                  const atWhole = hasContainSlack && rawZoom <= minZoom + 0.015;
                  return (
                    <label className="mt-2 flex items-center gap-3 text-[12px] text-[#57534E]">
                      <span className="shrink-0 font-medium">{t.frameZoom}</span>
                      <input
                        type="range"
                        min={minZoom}
                        max={4}
                        step={0.02}
                        value={sliderValue}
                        onChange={(e) => {
                          const zoom = Number(e.target.value);
                          if (hasContainSlack && zoom <= minZoom + 0.01) {
                            fitWholePicture();
                            return;
                          }
                          const hNow = (crop.w * ai) / STRIP_ASPECT;
                          const cx = crop.x + crop.w / 2;
                          const cy = crop.y + hNow / 2;
                          const nextW = coverCropW / zoom;
                          const nextH = (nextW * ai) / STRIP_ASPECT;
                          setCrop(
                            clampCrop(
                              { x: cx - nextW / 2, y: cy - nextH / 2, w: nextW },
                              ai
                            )
                          );
                          setSavedKind(null);
                        }}
                        className="h-2 flex-1 cursor-pointer accent-[#A8532A]"
                      />
                      <span className="w-[46px] shrink-0 text-end tabular-nums text-[#57534E]">
                        {atWhole ? (
                          <span>{t.zoomWhole}</span>
                        ) : (
                          <bdi dir="ltr">{Math.round(rawZoom * 100)}%</bdi>
                        )}
                      </span>
                    </label>
                  );
                })()}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={fitWholePicture}
                    className={`min-h-[44px] rounded-[10px] border px-3.5 text-[12px] font-medium cursor-pointer transition-colors ${
                      isWholeMode
                        ? "border-[#A8532A] bg-[#FBF3EE] text-[#A8532A]"
                        : "border-[#EAE4DC] bg-white text-[#1C1917]"
                    }`}
                  >
                    {t.cropWhole}
                  </button>
                  <button
                    type="button"
                    onClick={resetCrop}
                    className={`min-h-[44px] rounded-[10px] border px-3.5 text-[12px] font-medium cursor-pointer transition-colors ${
                      !isWholeMode
                        ? "border-[#A8532A] bg-[#FBF3EE] text-[#A8532A]"
                        : "border-[#EAE4DC] bg-white text-[#1C1917]"
                    }`}
                  >
                    {t.frameReset}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex aspect-[375/144] items-center justify-center rounded-[12px] border border-dashed border-[#D6D0C8] bg-[#F4EFE8] text-[12px] font-medium text-[#57534E]">
                <bdi dir="ltr">375 × 144</bdi>
              </div>
            )}

            <p className="mt-2 text-[12px] leading-relaxed text-[#57534E]">{t.stripGuide}</p>

            {stripUrl && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div>
                  <div className="mb-1 text-[11px] font-medium text-[#57534E]">Apple Wallet</div>
                  <div className="relative aspect-[375/144] overflow-hidden rounded-[8px] border border-[#EAE4DC]" style={{ backgroundColor: bg }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={stripUrl}
                      alt=""
                      style={cropBandStyle(cropNow, ai, STRIP_ASPECT)}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-1 text-[11px] font-medium text-[#57534E]">{t.frameGoogle}</div>
                  <div className="relative aspect-[1032/336] overflow-hidden rounded-[8px] border border-dashed border-[#D6D0C8]" style={{ backgroundColor: bg }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={stripUrl}
                      alt=""
                      style={cropBandStyle(cropNow, ai, GOOGLE_HERO_ASPECT)}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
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
                    setNat(null);
                    setCrop(null);
                    setPhotoColor(null);
                    setUploadError(null);
                    setSavedKind(null);
                  }}
                  className="h-[44px] px-3 text-[13px] font-medium text-[#57534E] underline underline-offset-4"
                >
                  {t.stripRemove}
                </button>
              )}
            </div>
            {uploadError && (
              <p className="mt-2 text-[13px] font-medium text-[#C0362C]" role="alert">
                {uploadError}
              </p>
            )}
            <p className="mt-2 text-[12.5px] text-[#57534E]">
              {stripUrl ? t.stripUsing : t.stripGenerated}
            </p>
          </section>

          <section className="rounded-[20px] border border-[#EAE4DC] bg-white p-5">
            <h2 className="font-display text-[16px] font-bold text-[#1C1917]">
              {t.walletLogoTitle}
            </h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[#57534E]">
              {t.walletLogoHint}
            </p>

            <div className="mt-4 flex items-center gap-4">
              <div
                className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white shadow-[0_1px_4px_rgba(28,25,23,0.16)] ring-1 ring-[#EAE4DC]"
                style={{ backgroundColor: logoCircleBg }}
                aria-label={t.walletLogoPreview}
              >
                {effectiveGoogleLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={effectiveGoogleLogo}
                    alt=""
                    className="h-[70%] w-[70%] object-contain"
                  />
                ) : (
                  <span
                    className="text-[20px] font-bold"
                    style={{ color: textOnBrand(logoCircleBg) }}
                  >
                    {shop.name.trim().charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-[12.5px] font-semibold text-[#1C1917]">
                  {t.walletLogoPreview}
                </p>
                <p className="text-[12px] text-[#57534E]">
                  {walletLogoUrl ? t.walletLogoCustom : t.walletLogoAuto}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <input
                ref={logoFileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void uploadWalletLogo(file);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                disabled={uploadingLogo}
                onClick={() => logoFileRef.current?.click()}
                className="h-[44px] rounded-[12px] border border-[#EAE4DC] bg-[#FBF8F4] px-4 text-[13.5px] font-medium text-[#1C1917] disabled:opacity-60"
              >
                {uploadingLogo
                  ? t.walletLogoUploading
                  : walletLogoUrl
                    ? t.walletLogoReplace
                    : t.walletLogoUpload}
              </button>
              {walletLogoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setWalletLogoUrl(null);
                    setLogoUploadError(null);
                    setSavedKind(null);
                  }}
                  className="h-[44px] px-3 text-[13px] font-medium text-[#57534E] underline underline-offset-4"
                >
                  {t.walletLogoReset}
                </button>
              )}
            </div>
            {logoUploadError && (
              <p className="mt-2 text-[13px] font-medium text-[#C0362C]" role="alert">
                {logoUploadError}
              </p>
            )}
          </section>

          <div className="rounded-[20px] border border-[#EAE4DC] bg-white p-5">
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
        <aside className="order-1 lg:order-2 lg:sticky lg:top-[128px]">
          <div className="rounded-[22px] border border-[#EAE4DC] bg-white p-4">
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
                  className={`min-h-[44px] flex-1 rounded-[10px] text-[13px] font-semibold transition-colors cursor-pointer ${
                    platform === option.key
                      ? "bg-white text-[#1C1917] shadow-[0_1px_2px_rgba(28,25,23,.08)]"
                      : "text-[#57534E] hover:text-[#1C1917]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {preview.isSample && (
              <div className="mt-3 flex justify-center">
                <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                  {t.sampleBadge}
                </span>
              </div>
            )}

            <div className="mt-4 rounded-[16px] bg-[#F4EFE8] p-4">
              <div className="mx-auto w-full max-w-[300px]">
                {platform === "apple" ? (
                  <WalletPassPreview
                    shopName={shop.name}
                    logoUrl={shop.logoUrl}
                    stripUrl={stripUrl}
                    rewardLabel={shop.rewardLabel}
                    memberName={preview.memberName}
                    count={preview.count}
                    target={preview.target}
                    mode={shop.mode}
                    bg={bg}
                    fg={fg}
                    labelColor={label}
                    stripCrop={cropNow}
                    qrSvg={preview.qrSvg}
                    code={preview.code}
                    lang={lang}
                  />
                ) : (
                  <GooglePassPreview
                    shopName={shop.name}
                    logoUrl={effectiveGoogleLogo}
                    logoCircleBg={logoCircleBg}
                    stripUrl={stripUrl}
                    memberName={preview.memberName}
                    rewardLabel={shop.rewardLabel}
                    count={preview.count}
                    target={preview.target}
                    mode={shop.mode}
                    bg={bg}
                    stripCrop={cropNow}
                    qrSvg={preview.qrSvg}
                    code={preview.code}
                    lang={lang}
                  />
                )}
              </div>
            </div>

            <p className="mt-3 text-[12px] leading-relaxed text-[#57534E]">{t.stickyHint}</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[#57534E]">
              {preview.isSample ? t.sampleNote : t.liveMemberNote(preview.memberName)}
            </p>

            {walletTest && (
              <div className="mt-4 border-t border-[#F0EDE8] pt-3.5 space-y-2">
                <p className="text-[12px] font-semibold text-[#1C1917]">
                  {t.testOnPhone}
                </p>
                <div className="flex flex-col gap-2">
                  <a
                    href={walletTest.appleHref || walletTest.joinHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] w-full rounded-[12px] bg-[#1C1917] px-4 text-[13.5px] font-semibold text-white inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.56-1.702" />
                    </svg>
                    {t.testApple}
                  </a>
                  <a
                    href={walletTest.googleHref || walletTest.joinHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] w-full rounded-[12px] border border-[#EAE4DC] bg-white px-4 text-[13.5px] font-semibold text-[#1C1917] inline-flex items-center justify-center gap-2 hover:border-[#A8532A]/40 transition-colors"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3.5 8.5A2.5 2.5 0 0 1 6 6h11a2 2 0 0 1 2 2v1.5" />
                      <path d="M3.5 8.5v9A2.5 2.5 0 0 0 6 20h12.5a2 2 0 0 0 2-2v-8.5" />
                      <path d="M16.5 13.2h4v4.8h-4a2.4 2.4 0 0 1 0-4.8Z" />
                    </svg>
                    {t.testGoogle}
                  </a>
                </div>
                {dirty && (
                  <p className="text-[11.5px] text-[#57534E]">{t.testSaveFirst}</p>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
