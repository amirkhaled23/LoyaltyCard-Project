export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function channelToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const [rs, gs, bs] = [r, g, b].map(channelToLinear);
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function isLightColor(hex: string): boolean {
  return getRelativeLuminance(hex) > 0.6;
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Mix `hex` toward `target` by `amount` (0..1) and return a hex string. */
export function mixHex(hex: string, target: string, amount: number): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(target);
  const clamp = Math.min(1, Math.max(0, amount));
  const to = (x: number, y: number) =>
    Math.round(x + (y - x) * clamp)
      .toString(16)
      .padStart(2, "0");
  return `#${to(a.r, b.r)}${to(a.g, b.g)}${to(a.b, b.b)}`.toUpperCase();
}

export function darkenHex(hex: string, amount: number): string {
  return mixHex(hex, "#000000", amount);
}

export function contrastRatio(a: string, b: string): number {
  const la = getRelativeLuminance(a);
  const lb = getRelativeLuminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}

/**
 * The text colour for a shop's brand surface: white only when it actually
 * clears 4.5:1 on that colour, ink otherwise. Never assume white.
 */
export function textOnBrand(hex: string): "#FFFFFF" | "#1C1917" {
  return contrastRatio(hex, "#FFFFFF") >= 4.5 ? "#FFFFFF" : "#1C1917";
}

/**
 * The far end of the card gradient: the brand mixed 14% with black, and deeper
 * still for very light brands so the white QR tile keeps reading.
 */
export function brandDeep(hex: string): string {
  const extra = getRelativeLuminance(hex) > 0.8 ? 0.1 : 0;
  return darkenHex(hex, 0.14 + extra);
}
