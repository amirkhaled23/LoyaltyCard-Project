/**
 * The shape an owner picks for their logo at the crop step. Stored on the shop,
 * so the card, the join page, the staff screen and the printed QR all draw the
 * same outline instead of each one choosing for itself.
 */
export type LogoShape = "square" | "rounded" | "circle";

export function parseLogoShape(raw: unknown): LogoShape {
  const value = String(raw ?? "").trim().toLowerCase();
  if (value === "square") return "square";
  if (value === "circle") return "circle";
  return "rounded";
}

/** The CSS radius for a logo drawn at `size` pixels. */
export function logoRadius(shape: LogoShape, size: number): number {
  if (shape === "square") return Math.max(2, Math.round(size * 0.08));
  if (shape === "circle") return Math.round(size / 2);
  return Math.round(size * 0.28);
}
