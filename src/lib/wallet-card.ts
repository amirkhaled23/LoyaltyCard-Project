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
  heightPt: 495,
  radiusPt: 12,
  paddingPt: 16,
  header: { topPt: 13, logoPt: 40, gapPt: 9, namePt: 17, labelPt: 10, countPt: 28 },
  strip: { topPt: 65, heightPt: 144 },
  progress: { labelPt: 223, valuePt: 236 },
  reward: { labelPt: 259, valuePt: 272 },
  qr: { topPt: 295, sizePt: 124, tilePt: 148, radiusPt: 15 },
  code: { topPt: 456, sizePt: 12 },
  field: { labelPt: 10, valuePt: 16 },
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
  /** Which point of the strip stays in frame, 0-100, and how close it is. */
  stripFocusX: number;
  stripFocusY: number;
  stripZoom: number;
}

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
    // Centre and 1x when the shop has never framed its strip, which is exactly
    // how the picture was shown before framing existed.
    stripFocusX: clampPercent(shop.strip_focus_x, 50),
    stripFocusY: clampPercent(shop.strip_focus_y, 50),
    stripZoom: clampZoom(shop.strip_zoom),
  };
}

function clampPercent(value: unknown, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(100, Math.max(0, Math.round(n * 10) / 10));
}

function clampZoom(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1;
  // Below 1 is allowed on purpose: a shop must be able to pull back until the
  // whole picture is visible, even if that leaves the card colour showing
  // around it. 1 is exactly the plain cover fit, which is what every shop had
  // before framing existed.
  return Math.min(3, Math.max(0.4, Math.round(n * 100) / 100));
}

/**
 * How a picture sits inside its frame: cover-fitted, moved to the point the
 * owner picked, and zoomed in from there. Never stretched - the aspect ratio is
 * always kept, which is why this is object-position and a scale, not width and
 * height.
 */
export function cropStyle(focusX: number, focusY: number, zoom: number) {
  return {
    objectFit: "cover" as const,
    objectPosition: `${focusX}% ${focusY}%`,
    transform: zoom === 1 ? undefined : `scale(${zoom})`,
    transformOrigin: `${focusX}% ${focusY}%`,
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
  heightPt: 392,
  radiusPt: 16,
  paddingPt: 16,
  header: { topPt: 14, logoPt: 40, gapPt: 10, issuerPt: 9, programPt: 15 },
  hero: { topPt: 64, heightPt: 118 },
  points: { sizePt: 26 },
  barcode: { heightPt: 108, sizePt: 72 },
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
