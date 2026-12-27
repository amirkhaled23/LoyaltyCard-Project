/**
 * Moving a shop from one card type to the other. The card type belongs to the
 * shop, so every member moves with it, and their progress is converted by the
 * same ratio the shop already uses: a full stamp card is worth one reward, and
 * one reward is worth the points target.
 */

import type { Program } from "@/lib/loyalty";

export interface MemberProgressRow {
  id: string;
  stamps: number;
  points: number;
}

export interface ConversionPlan {
  from: Program;
  to: Program;
  affected: number;
  /** New value -> the members who land on it, so one update serves each group. */
  groups: { value: number; ids: string[] }[];
  /** Two or three worked examples for the confirmation. */
  sample: { from: number; to: number }[];
}

/** The value a member's progress becomes on the other card. */
export function convertValue(input: {
  from: Program;
  to: Program;
  value: number;
  stampsTarget: number;
  pointsTarget: number;
}): number {
  const stampsTarget = Math.max(2, input.stampsTarget);
  const pointsTarget = Math.max(1, input.pointsTarget);
  const value = Math.max(0, Math.floor(Number(input.value) || 0));

  if (input.to === "points") {
    // A full stamp card is one reward, and one reward is the points target.
    return Math.max(0, Math.floor((value / stampsTarget) * pointsTarget));
  }
  // Back the other way, and never enough to hand out a free reward: one stamp
  // below the target is the most a conversion can give.
  return Math.min(
    stampsTarget - 1,
    Math.max(0, Math.floor((value / pointsTarget) * stampsTarget))
  );
}

export function planConversion(input: {
  rows: MemberProgressRow[];
  from: Program;
  to: Program;
  stampsTarget: number;
  pointsTarget: number;
}): ConversionPlan {
  const groups = new Map<number, string[]>();
  const sample: { from: number; to: number }[] = [];

  for (const row of input.rows) {
    const current = input.from === "points" ? Number(row.points) || 0 : Number(row.stamps) || 0;
    const next = convertValue({
      from: input.from,
      to: input.to,
      value: current,
      stampsTarget: input.stampsTarget,
      pointsTarget: input.pointsTarget,
    });
    const list = groups.get(next) || [];
    list.push(row.id);
    groups.set(next, list);
    if (current > 0 && sample.length < 3 && !sample.some((s) => s.from === current)) {
      sample.push({ from: current, to: next });
    }
  }

  return {
    from: input.from,
    to: input.to,
    affected: input.rows.length,
    groups: [...groups.entries()].map(([value, ids]) => ({ value, ids })),
    sample,
  };
}
