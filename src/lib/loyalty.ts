/**
 * Two ways to earn the same reward: a stamp per visit, or a point for every few
 * pounds. A shop picks one, or offers both and lets the member choose.
 */
export type LoyaltyMode = "stamps" | "points" | "both";
export type Program = "stamps" | "points";

export function parseMode(raw: unknown): LoyaltyMode {
  const value = String(raw ?? "").trim().toLowerCase();
  if (value === "points") return "points";
  if (value === "both") return "both";
  return "stamps";
}

export function parseProgram(raw: unknown): Program {
  return String(raw ?? "").trim().toLowerCase() === "points" ? "points" : "stamps";
}

/** Pounds a member must spend for one point. Anything silly becomes 10. */
export function parseEgpPerPoint(raw: unknown): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 1 || value > 10000) return 10;
  return Math.round(value * 100) / 100;
}

export function parsePointsTarget(raw: unknown): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 10 || value > 1000000) return 500;
  return Math.round(value);
}

/** Whole points for an amount spent. 250 EGP at 10 per point is 25 points. */
export function pointsForAmount(amount: number, egpPerPoint: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const rate = parseEgpPerPoint(egpPerPoint);
  return Math.floor(amount / rate);
}
