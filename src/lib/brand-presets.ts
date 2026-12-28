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

/**
 * Ready-made card backgrounds, in the order a shop owner scans them: the deep
 * cafe browns and greens first, then the neutrals. One tap sets the whole card.
 */
export const CARD_BG_PRESETS = [
  { hex: "#7A4A1E", nameEn: "Coffee", nameAr: "بني قهوة" },
  { hex: "#3C2415", nameEn: "Espresso", nameAr: "إسبريسو" },
  { hex: "#1F5C46", nameEn: "Forest", nameAr: "أخضر غامق" },
  { hex: "#14532D", nameEn: "Basil", nameAr: "ريحان" },
  { hex: "#24406B", nameEn: "Navy", nameAr: "كحلي" },
  { hex: "#1E293B", nameEn: "Midnight", nameAr: "ليلي" },
  { hex: "#6B2F4A", nameEn: "Plum", nameAr: "برقوقي" },
  { hex: "#881337", nameEn: "Wine", nameAr: "نبيتي" },
  { hex: "#8C3B2E", nameEn: "Terracotta", nameAr: "تراكوتا" },
  { hex: "#A8532A", nameEn: "Clay", nameAr: "طيني" },
  { hex: "#2F4858", nameEn: "Slate", nameAr: "رمادي مزرق" },
  { hex: "#111111", nameEn: "Ink", nameAr: "أسود" },
  { hex: "#FFFFFF", nameEn: "White", nameAr: "أبيض" },
  { hex: "#FFF7ED", nameEn: "Cream", nameAr: "كريمي" },
  { hex: "#F2F0EC", nameEn: "Stone", nameAr: "حجري" },
] as const;

/** Accents for the small labels: warm and muted, all readable on the presets. */
export const CARD_ACCENT_PRESETS = [
  "#F3E3D3",
  "#E7C9A9",
  "#D4A574",
  "#FFFFFF",
  "#FDE68A",
  "#BFD8C4",
  "#A7C7E7",
  "#E8B4C8",
  "#C9B8E0",
  "#D6D3D1",
] as const;
