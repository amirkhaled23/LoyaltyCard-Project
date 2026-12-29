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
   * Measured from a real store card (his own pass, 590 px for a 390 pt screen,
   * 1.5128 px per pt, scaled to a 375 pt card): header fields at the top right,
   * the photo as a large centred block, one row of two fields, then the code in
   * a square white panel near the bottom edge.
   */
  heightPt: 545,
  radiusPt: 12,
  paddingPt: 16,
  /**
   * The header owns a band of its own at the top of the card: the label and the
   * count sit inside it, on the card colour. The photo starts under the band,
   * so the count is never drawn on top of the picture at any balance.
   */
  header: { topPt: 14, labelPt: 11, countPt: 24, bandPt: 62 },
  /** The photo block: 285 x 170 pt, centred - 76% of the card's width, which
   *  is how wide the picture sits on a real store card. Its shape is the
   *  crop window's shape. */
  photo: { topPt: 62, widthPt: 285, heightPt: 170 },
  fields: { labelPt: 240, valuePt: 258, labelSizePt: 11, valueSizePt: 17 },
  qr: { topPt: 381, sizePt: 113, tilePt: 145, radiusPt: 14 },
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
 * The card's picture shape: the block Apple draws on a store card, 288 x 172 pt.
 * The crop window is locked to it, so the window the owner drags is exactly the
 * shape the card shows - on Apple and, through the same window, on Google.
 */
export const STRIP_ASPECT = 285 / 170;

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
      width: Math.min(400, Math.max(4, Math.round(rawW * 100) / 100)),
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
  return Math.min(400, Math.max(-400, Math.round(n * 100) / 100));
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
  // Everything below is in units of the picture's own height, so the numbers do
  // not depend on the picture's pixel size. The band cover-fits the picture, so
  // what it already shows is min(ai, ab) of the picture's width.
  const visibleW = Math.min(ai, ab);
  const visibleH = visibleW / ab;
  const windowW = (Math.max(1, crop.width) / 100) * af;
  const zoom = Math.max(1, visibleW / windowW);
  // The frame sits in the middle of the picture, so its left edge is not the
  // picture's left edge when the picture is wider than the card's shape.
  const frameOffsetX = Math.max(0, (ai - af) / 2);
  const windowCentreX = frameOffsetX + ((crop.left + crop.width / 2) / 100) * af;
  const windowCentreY = ((crop.top + crop.width / 2) / 100) * 1;
  const centreX = ((windowCentreX - (ai - visibleW) / 2) / visibleW) * 100;
  const centreY = ((windowCentreY - (1 - visibleH) / 2) / visibleH) * 100;
  return {
    objectFit: "cover" as const,
    objectPosition: "50% 50%",
    transform: `translate(${50 - zoom * centreX}%, ${50 - zoom * centreY}%) scale(${zoom})`,
    transformOrigin: "0 0",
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
export const GOOGLE_GEOMETRY = {
  widthPt: 375,
  heightPt: 420,
  radiusPt: 16,
  paddingPt: 16,
  header: { topPt: 14, logoPt: 40, gapPt: 10, issuerPt: 9, programPt: 15 },
  // The picture closes the card as a band: 75 of 420 is the bottom sixth,
  // which is what Google's own loyalty example and a real Google card show.
  hero: { topPt: 345, heightPt: 75 },
  points: { sizePt: 26 },
  barcode: { heightPt: 108, sizePt: 128 },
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
