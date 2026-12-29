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

/**
 * The unit the shop's own card counts in, and the target it counts to.
 *
 * The card design page, the customer card and the staff screen all follow the
 * shop's mode; the dashboard screens used to assume stamps, which showed a
 * points member's stamp history as if it were their balance.
 */
export function shopUnit(shop: {
  loyalty_mode?: string | null;
  reward_target?: number | null;
  points_target?: number | null;
}): { unit: Program; target: number } {
  if (parseMode(shop.loyalty_mode) === "points") {
    return { unit: "points", target: parsePointsTarget(shop.points_target) };
  }
  const target = Math.round(Number(shop.reward_target) || 0);
  return { unit: "stamps", target: target > 0 ? target : 8 };
}

/** A member's balance in the shop's own unit: points on a points card. */
export function memberBalance(
  member: { stamps?: number | null; points?: number | null },
  unit: Program
): number {
  const raw = unit === "points" ? member.points : member.stamps;
  return Math.max(0, Math.round(Number(raw) || 0));
}

export type Rung = { at: number; label: string; icon?: string };

/** Rungs as stored: objects or [count, label] pairs. Anything unreadable drops. */
export function parseRungs(raw: unknown): Rung[] {
  const list = Array.isArray(raw) ? raw : [];
  const out: Rung[] = [];
  for (const item of list) {
    if (out.length >= 6) break;
    if (Array.isArray(item)) {
      const at = Number(item[0]);
      const label = String(item[1] ?? "").trim();
      if (Number.isFinite(at) && at > 0) out.push({ at: Math.round(at), label });
      continue;
    }
    if (item && typeof item === "object") {
      const record = item as {
        at?: unknown;
        stamps?: unknown;
        label?: unknown;
        reward?: unknown;
        icon?: unknown;
      };
      const at = Number(record.at ?? record.stamps);
      const label = String(record.label ?? record.reward ?? "").trim();
      if (!Number.isFinite(at) || at <= 0) continue;
      const icon =
        typeof record.icon === "string" && record.icon ? record.icon : undefined;
      out.push(icon ? { at: Math.round(at), label, icon } : { at: Math.round(at), label });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/**
 * A rung in the shop's other unit. Same ratio the members' balances use, and a
 * rung that would come out meaningless in the new unit (3 points on a 500-point
 * card) is spread evenly across the new target instead: a reward that costs 3
 * points was never a reward.
 */
export function convertRungs(
  rungs: Rung[],
  fromTarget: number,
  toTarget: number,
  toMode: Program
): Rung[] {
  if (rungs.length === 0) return [];
  const from = Math.max(1, Number(fromTarget) || 1);
  const to = Math.max(1, Number(toTarget) || 1);
  const ratio = to / from;
  const scaled = rungs.map((rung) => ({
    ...rung,
    // A rung can never cost more than the whole card.
    at: Math.min(to, Math.max(1, Math.round(rung.at * ratio))),
  }));
  const floor = toMode === "points" ? Math.max(1, Math.round(to * 0.05)) : 2;
  const ordered = scaled.every((rung, i) => i === 0 || rung.at > scaled[i - 1].at);
  const sane = ordered && scaled.every((rung) => rung.at >= floor);
  if (sane) return scaled;
  const count = rungs.length;
  return rungs.map((rung, i) => ({
    ...rung,
    at: Math.max(floor, Math.round((to * (i + 1)) / count)),
  }));
}

/**
 * The ladder's editable rows, moved into the other unit.
 *
 * The card page and the settings page both hold the rungs as text rows and save
 * whatever is in them, so the rows themselves have to be in the unit the shop
 * will be stored in: a stamps shop must never save 188 and 500 as stamps. Same
 * maths as convertRungs, row for row, and a blank row stays blank.
 */
export function convertTierRows(
  rows: { at: string; label: string }[],
  fromTarget: number,
  toTarget: number,
  toMode: Program
): { at: string; label: string }[] {
  const filled = rows
    .map((row, index) => ({ row, index, at: Math.round(Number(row.at)) }))
    .filter((item) => Number.isFinite(item.at) && item.at > 0);
  if (filled.length === 0) return rows;
  const converted = convertRungs(
    filled.map((item) => ({ at: item.at, label: item.row.label })),
    fromTarget,
    toTarget,
    toMode
  );
  const out = rows.slice();
  [...filled]
    .sort((a, b) => a.at - b.at)
    .forEach((item, i) => {
      out[item.index] = { at: String(converted[i].at), label: item.row.label };
    });
  return out;
}

/**
 * The program a member sees. The shop decides it, and a shop still stored as
 * "both" lets the member's own choice break the tie.
 */
export function resolveProgram(
  shopModeRaw: unknown,
  memberProgramRaw: unknown
): Program {
  const mode = parseMode(shopModeRaw);
  return mode === "both" ? parseProgram(memberProgramRaw) : mode;
}

/**
 * The reward name shown on the wallet pass, matching the customer card's exact
 * rule: the top rung when at/above target, else the next rung up within target,
 * else the rung on the target, else the shop's reward_label.
 */
export function cardRewardLabel(input: {
  rewardLabel: string;
  rewardTiers?: unknown;
  count?: number;
  target: number;
}): string {
  const rungs = parseRungs(input.rewardTiers);
  const shown = typeof input.count === "number" ? input.count : 0;
  const top = rungs.length > 0 ? rungs[rungs.length - 1] : null;
  if (shown >= input.target && top && top.label.trim()) {
    return top.label.trim();
  }
  const next = rungs.find((r) => r.at > shown && r.at <= input.target && r.label.trim());
  if (next) return next.label.trim();
  const exact = rungs.find((r) => r.at === input.target && r.label.trim());
  if (exact) return exact.label.trim();
  return String(input.rewardLabel || "").trim();
}

/**
 * Whether a member is close to completing their card:
 * - On stamps: 1 stamp short of target.
 * - On points: at least 80% of target (or 1 point short on tiny targets).
 */
export function isNearReward(
  balance: number,
  target: number,
  unit: Program
): boolean {
  if (target <= 1 || balance < 0 || balance >= target) return false;
  if (unit === "points") {
    const threshold = Math.min(target - 1, Math.floor(target * 0.8));
    return balance >= threshold;
  }
  return balance === target - 1;
}
