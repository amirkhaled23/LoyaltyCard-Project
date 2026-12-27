/** The most a card may show: a count never runs past its own target. */
export function clampStamps(stamps: number, target: number): number {
  const n = Number.isFinite(stamps) ? Math.max(0, Math.trunc(stamps)) : 0;
  const t = Number.isFinite(target) ? Math.trunc(target) : 0;
  return t > 0 ? Math.min(n, t) : n;
}
