/**
 * Curated brand colours. Every one of them clears 4.5:1 against white, so the
 * card's contrast function always lands on white text and never a muddy pair.
 */
export const BRAND_PRESETS = [
  { hex: "#A8532A", nameEn: "Clay", nameAr: "طيني" },
  { hex: "#1F5C46", nameEn: "Forest", nameAr: "أخضر غامق" },
  { hex: "#24406B", nameEn: "Navy", nameAr: "كحلي" },
  { hex: "#6B2F4A", nameEn: "Plum", nameAr: "برقوقي" },
  { hex: "#7A4A1E", nameEn: "Coffee", nameAr: "بني قهوة" },
  { hex: "#2F4858", nameEn: "Slate", nameAr: "رمادي مزرق" },
  { hex: "#8C3B2E", nameEn: "Terracotta", nameAr: "تراكوتا" },
  { hex: "#3F5B2A", nameEn: "Olive", nameAr: "زيتوني" },
] as const;

export const DEFAULT_BRAND_COLOR = BRAND_PRESETS[0].hex;
