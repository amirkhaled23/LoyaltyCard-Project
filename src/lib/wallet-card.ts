import { contrastRatio, darkenHex, mixHex, textOnBrand } from "@/lib/color";
import { unitWord } from "@/lib/card-messages";

/**
 * The Apple Wallet storeCard, measured once.
 *
 * Every number here is a point value on Apple's 375pt-wide pass, and it is the
 * same geometry the mockup was drawn from. The preview in the dashboard and the
 * pass builder both read this object, so what an owner approves on screen is the
 * card that gets signed.
 */
export const WALLET_GEOMETRY = {
  widthPt: 375,
  /**
   * Apple Wallet storeCard layout: header row at the top, full-bleed 375 × 144 pt
   * strip edge to edge directly underneath (no inset, no rounding on the image),
   * one row of two fields, then the QR code in a square white panel near the bottom.
   */
  heightPt: 520,
  radiusPt: 16,
  paddingPt: 16,
  /**
   * The header owns a band of its own at the top of the card: the logo/shop name
   * sit on the leading edge and the counter label + balance on the trailing edge.
   * The full-bleed strip starts directly under the band.
   */
  header: { topPt: 14, labelPt: 11, countPt: 22, bandPt: 66 },
  /** The full-bleed Apple storeCard strip: 375 × 144 pt, edge to edge under the header. */
  photo: { topPt: 66, widthPt: 375, heightPt: 144 },
  fields: { labelPt: 228, valuePt: 246, labelSizePt: 11, valueSizePt: 17 },
  qr: { topPt: 348, sizePt: 113, tilePt: 145, radiusPt: 14 },
  field: { labelPt: 11, valuePt: 17 },
} as const;

/**
 * A point on the card, as pixels.
 *
 * The preview draws the card at its true design size (375 points wide) and then
 * scales the whole thing as one unit to fit its container. That is why this
 * returns plain pixels rather than container units: on a fixed canvas nothing
 * inside can overflow its own layout, and the corner radius keeps the same
 * relationship to the type at every width.
 */
export function pt(points: number): string {
  return `${points}px`;
}

export interface WalletDesign {
  bg: string;
  fg: string;
  label: string;
  stripUrl: string | null;
  /** The part of the picture the card shows. */
  stripCrop: StripCrop;
}

/**
 * The window onto the shop's picture, in percentages of the card's strip frame.
 *
 * `left` and `top` are where the window's top-left corner sits relative to the
 * frame (0 is the frame's own edge, negative is outside it), and `width` is the
 * window's width. The window's height is always the frame's height times the
 * same `width`, because the window is locked to the frame's shape. Everything
 * that draws the picture - the card page, both dashboard previews - reads this
 * one value, so the picture cannot land in two places differently.
 */
export interface StripCrop {
  left: number;
  top: number;
  width: number;
}

/**
 * The card's strip shape: Apple's full-bleed storeCard strip, 375 × 144 pt.
 * The crop window is locked to it, so the window the owner drags is exactly the
 * full-bleed band drawn edge to edge under the header.
 */
export const STRIP_ASPECT = 375 / 144;

/** A shop that has never framed its picture: the whole cover, centred. */
export const FULL_STRIP: StripCrop = { left: 0, top: 0, width: 100 };

export interface WalletDesignRow {
  brand_color?: string | null;
  wallet_bg_color?: string | null;
  wallet_fg_color?: string | null;
  wallet_label_color?: string | null;
  wallet_strip_url?: string | null;
  strip_focus_x?: number | null;
  strip_focus_y?: number | null;
  strip_zoom?: number | null;
}

const HEX = /^#[0-9a-fA-F]{6}$/;

function hexOrNull(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = String(value).trim();
  return HEX.test(trimmed) ? trimmed.toUpperCase() : null;
}

/**
 * The card's colours: what the owner chose, or the defaults that read correctly
 * on this shop's brand. Never white-on-white: the text colour is picked by
 * contrast, and the label colour is the text colour pulled toward the
 * background so it stays a solid colour Apple can take.
 */
export function walletDesign(shop: WalletDesignRow): WalletDesign {
  const bg = hexOrNull(shop.wallet_bg_color) || hexOrNull(shop.brand_color) || "#A8532A";
  const fg = hexOrNull(shop.wallet_fg_color) || textOnBrand(bg);
  const label = hexOrNull(shop.wallet_label_color) || mixHex(fg, bg, 0.22);
  const stripUrl = (shop.wallet_strip_url || "").trim() || null;
  return {
    bg,
    fg,
    label,
    stripUrl,
    stripCrop: stripCropFrom(shop),
  };
}

/**
 * The saved window, from the three numbers the shop row carries.
 *
 * The columns are older than the crop tool, so their meaning changed rather
 * than the database: `strip_focus_x` and `strip_focus_y` are the window's
 * left and top, and `strip_zoom` is its width. Anything stored before the
 * change is a zoom of 0.4 to 3 and is converted exactly, so a shop that had
 * already framed its picture keeps the framing it chose.
 */
export function stripCropFrom(shop: WalletDesignRow): StripCrop {
  const rawX = Number(shop.strip_focus_x);
  const rawY = Number(shop.strip_focus_y);
  const rawW = Number(shop.strip_zoom);
  if (Number.isFinite(rawW) && rawW > 3.5) {
    return {
      left: clampSpan(rawX, 0),
      top: clampSpan(rawY, 0),
      width: Math.min(1000, Math.max(4, Math.round(rawW * 100) / 100)),
    };
  }
  // The old framing: cover fit, then zoomed about the focus point. The visible
  // window was width 100/zoom, offset by focus x (1 - 1/zoom).
  const zoom = Number.isFinite(rawW) && rawW > 0 ? rawW : 1;
  const fx = clampPercent(rawX, 50);
  const fy = clampPercent(rawY, 50);
  const width = 100 / zoom;
  const inset = 1 - width / 100;
  return {
    left: Math.round(fx * inset * 100) / 100,
    top: Math.round(fy * inset * 100) / 100,
    width: Math.round(width * 100) / 100,
  };
}

function clampSpan(value: unknown, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(1000, Math.max(-1000, Math.round(n * 100) / 100));
}

function clampPercent(value: unknown, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(100, Math.max(0, Math.round(n * 10) / 10));
}



/**
 * How a picture sits inside its frame: cover-fitted, moved to the point the
 * owner picked, and zoomed in from there. Never stretched - the aspect ratio is
 * always kept, which is why this is object-position and a scale, not width and
 * height.
 */
export function cropStyle(crop: StripCrop) {
  // The picture is cover-fitted into the frame first, which is the plain card
  // every shop had before framing existed. Then it is scaled up so the window
  // fills the frame, and moved so the window's corner lands on the frame's.
  // No aspect ratio has to be known here, which is why the same numbers work
  // in the dashboard preview, on the customer's card and in an email.
  const scale = 100 / Math.max(1, crop.width);
  return {
    objectFit: "cover" as const,
    transform: `scale(${scale}) translate(${-crop.left}%, ${-crop.top}%)`,
    transformOrigin: "0 0",
  };
}

/**
 * How the picture fills its band on the card: the window's centre, cover-cropped
 * to the band's own shape.
 *
 * A card never shows bars. Google's hero and Apple's block are both full-bleed,
 * so a window larger than the picture (a whole picture framed with room to
 * spare) still fills the band edge to edge, cropped the way the wallet crops it.
 */
export function cropFillStyle(crop: StripCrop) {
  const centreX = Math.min(100, Math.max(0, crop.left + crop.width / 2));
  const centreY = Math.min(100, Math.max(0, crop.top + crop.width / 2));
  return {
    objectFit: "cover" as const,
    objectPosition: `${centreX}% ${centreY}%`,
  };
}

/**
 * How the picture fills its band while honouring the window the owner framed.
 *
 * `cropFillStyle` only moved the picture's centre, so a window that left the
 * picture's own white edge out still showed that edge on the card: the band
 * cover-fits the whole picture's width. The window is narrower than the whole
 * picture, so the band has to be zoomed by the ratio between them. `aspect` is
 * the picture's own width over height; without it the zoom cannot be known,
 * and the band falls back to the plain cover fit.
 */
export function cropBandStyle(crop: StripCrop, aspect: number, boxAspect: number) {
  const af = STRIP_ASPECT;
  const ai = Number.isFinite(aspect) && aspect > 0 ? aspect : af;
  const ab = Number.isFinite(boxAspect) && boxAspect > 0 ? boxAspect : af;

  // Convert the saved frame-relative crop back to fractions of the image itself
  // (exact inverse of cropToFrame in WalletDesignForm).
  const coverW = ai >= af ? ai / af : 1;
  const coverH = coverW / ai;
  const offX = (1 - coverW) / 2;
  const offY = (1 / af - coverH) / 2;

  const imgX = (crop.left / 100 - offX) / coverW;
  const imgY = (crop.top / 100 / af - offY) / coverH;
  const imgW = Math.max(0.01, crop.width / 100 / coverW);
  const imgH = (imgW * ai) / af;
  const cx = imgX + imgW / 2;
  const cy = imgY + imgH / 2;

  // Whole-picture ("contain") mode: when the owner zoomed out so the entire
  // photo fits inside the strip frame, show all of it centred on the card
  // background colour instead of slicing edges off.
  if (
    imgW >= 0.995 &&
    imgH >= 0.995 &&
    Math.abs(cx - 0.5) <= 0.02 &&
    Math.abs(cy - 0.5) <= 0.02
  ) {
    const widthPct = ai >= ab ? 100 : (ai / ab) * 100;
    const heightPct = ai >= ab ? (ab / ai) * 100 : 100;
    return {
      position: "absolute" as const,
      left: `${(100 - widthPct) / 2}%`,
      top: `${(100 - heightPct) / 2}%`,
      width: `${widthPct}%`,
      height: `${heightPct}%`,
      maxWidth: "none" as const,
      maxHeight: "none" as const,
      display: "block" as const,
      objectFit: "fill" as const,
    };
  }

  // Partially zoomed-out window: keep the chosen crop window inside the band
  // without distorting its aspect ratio or forcing full-bleed cover cropping.
  if (imgW > 1.005 || imgH > 1.005) {
    const widthPct = Math.min(100 / imgW, (100 / imgH) * (ai / ab));
    const heightPct = widthPct * (ab / ai);
    return {
      position: "absolute" as const,
      left: `${50 - cx * widthPct}%`,
      top: `${50 - cy * heightPct}%`,
      width: `${widthPct}%`,
      height: `${heightPct}%`,
      maxWidth: "none" as const,
      maxHeight: "none" as const,
      display: "block" as const,
      objectFit: "fill" as const,
    };
  }

  // For a very wide band (like Google's 5:1 hero strip), if the image is
  // portrait/square or the crop window is wider than the image itself, forcing
  // full-width cover slices off ~70%+ of the subject vertically (cutting logos
  // and text in half). Fit the cropped window's height cleanly inside the band
  // instead so the whole framed subject reads clearly on the card background.
  const isWideBand = ab > af * 1.5;
  if (isWideBand && (imgW > 1.01 || ai < 1.25)) {
    const heightPct = (1 / imgH) * 100;
    const widthPct = heightPct * (ai / ab);
    return {
      position: "absolute" as const,
      left: `${50 - cx * widthPct}%`,
      top: `${50 - cy * heightPct}%`,
      width: `${widthPct}%`,
      height: `${heightPct}%`,
      maxWidth: "none" as const,
      maxHeight: "none" as const,
      display: "block" as const,
      objectFit: "fill" as const,
    };
  }

  // Size the <img> directly in percentage of the container so NO pixels are ever
  // pre-clipped by object-fit: cover + object-position: 50% 50%. Keeping
  // heightPct = widthPct * (ab / ai) preserves the image's exact aspect ratio.
  let widthPct = (1 / imgW) * 100;
  let heightPct = widthPct * (ab / ai);

  if (heightPct < 100) {
    heightPct = 100;
    widthPct = heightPct * (ai / ab);
  }
  if (widthPct < 100) {
    widthPct = 100;
    heightPct = widthPct * (ab / ai);
  }

  // Position so the crop centre lands at the box centre, clamped so every edge
  // stays flush with the box (zero letterboxing, zero gap).
  const leftPct = Math.min(0, Math.max(100 - widthPct, 50 - cx * widthPct));
  const topPct = Math.min(0, Math.max(100 - heightPct, 50 - cy * heightPct));

  return {
    position: "absolute" as const,
    left: `${leftPct}%`,
    top: `${topPct}%`,
    width: `${widthPct}%`,
    height: `${heightPct}%`,
    maxWidth: "none" as const,
    maxHeight: "none" as const,
    display: "block" as const,
    objectFit: "fill" as const,
  };
}

/** True when the text on the card is hard to read, so the page can say so. */
export function designContrastWarning(design: WalletDesign): boolean {
  return contrastRatio(design.bg, design.fg) < 4.5;
}

/**
 * The words on the card. One place, so the preview and the pass cannot disagree:
 * the count is the shop's own programme (stamps or points), the progress line
 * spells out the unit, and the reward line is the shop's reward name.
 */
export function walletCardText(input: {
  mode: "stamps" | "points";
  count: number;
  target: number;
  rewardLabel: string;
  /** The language of the labels. The pass itself writes them in Arabic. */
  lang?: "en" | "ar";
}) {
  const ar = input.lang === "ar";
  return {
    counterLabel: ar
      ? input.mode === "points" ? "نقاط" : "أختام"
      : input.mode === "points" ? "POINTS" : "STAMPS",
    count: String(input.count),
    progressLabel: ar ? "التقدم" : "PROGRESS",
    // Arabic counts a bare number with "من": "6 من 8" reads; "6 / 8 ختم" does
    // not, because the unit stays singular after a number above two.
    progressValue: ar
      ? `${input.count} من ${input.target}`
      : `${input.count} / ${input.target} ${unitWord(input.target, input.mode)}`,
    rewardLabel: ar ? "المكافأة" : "REWARD",
    rewardValue: input.rewardLabel,
  };
}

/**
 * A believable count for the preview: just short of the reward for a stamp card,
 * most of the way there for a points card. It is a sample, and the page says so.
 */
export function previewCount(mode: "stamps" | "points", target: number): number {
  const safe = Math.max(1, Math.round(target || 1));
  if (mode === "points") return Math.round(safe * 0.7);
  return Math.max(1, Math.min(safe - 1, 7));
}

/** The far end of the strip's fallback gradient. */
export function stripDeep(bg: string): string {
  return darkenHex(bg, 0.3);
}

/**
 * The Google Wallet loyalty card, measured from Google's own field list.
 *
 * Google draws this card itself from named fields, so the numbers here follow
 * its layout rather than ours: a circular programme logo with the issuer and
 * programme names beside it, a hero band at full width, then the account name,
 * the points module, the text rows, and the barcode on a light strip.
 * https://developers.google.com/wallet/retail/loyalty-cards/resources/template
 */
export const GOOGLE_HERO_ASPECT = 1032 / 336;

export const GOOGLE_GEOMETRY = {
  widthPt: 375,
  heightPt: 505,
  radiusPt: 22,
  paddingPt: 18,
  header: { topPt: 14, logoPt: 32, gapPt: 10, issuerPt: 15, programPt: 23 },
  // Google Wallet renders Loyalty heroImage at 1032 x 336 (3.07:1): 375 / 122 = 3.074.
  hero: { topPt: 383, heightPt: 122 },
  points: { sizePt: 15 },
  barcode: { heightPt: 124, sizePt: 146 },
} as const;

/** The same data, in Google's field names. */
export function googleCardText(input: {
  mode: "stamps" | "points";
  count: number;
  target: number;
  rewardLabel: string;
  memberName: string;
  /** The language of the labels. Our own pass writes them in Arabic. */
  lang?: "en" | "ar";
}) {
  // What Google actually renders for us, field for field: the balance is the
  // count on its own, and the one text row says what is left and what it buys.
  // There is no second line repeating the count.
  const remaining = Math.max(0, input.target - input.count);
  const ar = input.lang === "ar";
  return {
    pointsLabel: ar
      ? input.mode === "points" ? "نقاط" : "أختام"
      : input.mode === "points" ? "POINTS" : "STAMPS",
    balance: String(input.count),
    memberLabel: ar ? "العضو" : "MEMBER",
    memberValue: input.memberName,
    rewardLabel: ar ? "المكافأة" : "REWARD",
    rewardValue: ar
      ? remaining === 0
        ? "مكافأتك جاهزة"
        : `باقي ${remaining} على ${input.rewardLabel}`
      : remaining === 0
        ? "Your reward is ready"
        : `${remaining} more ${unitWord(remaining, input.mode)} for ${input.rewardLabel}`,
  };
}
