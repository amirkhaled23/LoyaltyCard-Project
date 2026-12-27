/**
 * The small line on the customer's card, in the shop's own voice. The built-in
 * lines are plain, simple English: the count and nothing else. Each state has a
 * pool; one line is picked from it and stays put for that card, so a refresh or
 * a live update does not make the words flicker.
 *
 * A shop can replace any of these with its own text, in whatever language it
 * writes. Nothing Arabic ships as a default.
 *
 * The lines carry the count only. The reward name is the hero line above them.
 */
export type CardMessageState = "collecting" | "oneLeft" | "ready" | "used";

/** How Egyptians count stamps out loud. */
export function stampsAr(n: number): string {
  if (n === 1) return "ختم واحد";
  if (n === 2) return "ختمين";
  if (n >= 3 && n <= 10) return `${n} أختام`;
  return `${n} ختم`;
}

/** "1 stamp" / "2 stamps" - the unit the default lines are built from. */
function stampsEn(n: number): string {
  return n === 1 ? "1 stamp" : `${n} stamps`;
}

const collecting = [
  (left: number) => `${stampsEn(left)} to go`,
  (left: number) => `${stampsEn(left)} left`,
  (left: number) => `${stampsEn(left)} more to go`,
  (left: number) => `Just ${stampsEn(left)} to go`,
  (left: number) => `${stampsEn(left)} to go, keep going`,
  (left: number) => `Only ${stampsEn(left)} left`,
  (left: number) => `${stampsEn(left)} to go until your reward`,
  (left: number) => `You are ${stampsEn(left)} away`,
  (left: number) => `${stampsEn(left)} to go, almost there`,
];

const oneLeft = [
  () => "1 stamp to go",
  () => "Just 1 stamp to go",
  () => "1 stamp left",
  () => "One more stamp to go",
  () => "One stamp and it is yours",
  () => "1 stamp away from your reward",
  () => "Nearly there, 1 stamp to go",
  () => "One last stamp",
  () => "1 stamp left, almost there",
];

const ready = [
  () => "Your reward is ready",
  () => "Your reward is ready, show this card",
  () => "Reward unlocked",
  () => "All stamps collected, reward ready",
  () => "Your reward is waiting",
  () => "Reward ready, ask at the counter",
  () => "Your reward is ready to collect",
  () => "You did it, reward ready",
  () => "Reward ready for you",
];

const used = [
  () => "Reward used, start again",
  () => "Reward used, a new card has started",
  () => "Reward claimed, start again",
  () => "Enjoy, your new card is ready",
  () => "Reward used, collect again from zero",
  () => "Done, start collecting again",
  () => "New card started, collect again",
  () => "Reward used, here we go again",
  () => "Reward used, ready for the next one",
];

const POOLS: Record<CardMessageState, ((left: number) => string)[]> = {
  collecting,
  oneLeft,
  ready,
  used,
};

/** The state the card is in, from the count alone. */
export function cardMessageState(
  stamps: number,
  target: number
): CardMessageState {
  if (stamps >= target) return "ready";
  if (target - stamps === 1) return "oneLeft";
  return "collecting";
}

/**
 * One line for this state. `seed` keeps it stable for a given card and count;
 * pass a random seed for a one-off toast.
 */
export function cardMessage(
  state: CardMessageState,
  left: number,
  seed: number
): string {
  const pool = POOLS[state];
  const index = Math.abs(Math.floor(seed)) % pool.length;
  return pool[index](Math.max(0, left));
}

/** The three fields a shop can write itself. */
export interface ShopCardMessages {
  collecting: string[];
  ready: string[];
  used: string[];
}

const EMPTY: ShopCardMessages = { collecting: [], ready: [], used: [] };

function asLines(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((line): line is string => typeof line === "string")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 12);
}

/** Whatever the shop stored, in a shape the card can always render. */
export function parseCardMessages(raw: unknown): ShopCardMessages {
  if (!raw || typeof raw !== "object") return EMPTY;
  const obj = raw as Record<string, unknown>;
  return {
    collecting: asLines(obj.collecting),
    ready: asLines(obj.ready),
    used: asLines(obj.used),
  };
}

/** "3 stamps" / "3 أختام", for the {stamps} placeholder. */
export function stampsWord(n: number, lang: "en" | "ar"): string {
  if (lang === "ar") return stampsAr(n);
  return n === 1 ? "1 stamp" : `${n} stamps`;
}

/**
 * Fill a shop-written line. {reward} is wrapped in a first-strong isolate so a
 * Latin reward name inside an Arabic sentence keeps its own direction.
 */
export function renderCardTemplate(
  template: string,
  ctx: { count: number; stamps: string; reward: string }
): string {
  return template
    .replace(/\{count\}/g, String(ctx.count))
    .replace(/\{stamps\}/g, ctx.stamps)
    .replace(/\{reward\}/g, `\u2068${ctx.reward}\u2069`);
}

/**
 * The line to show: the shop's own if it wrote one, otherwise the built-in
 * pool. Same seed either way, so it never changes under the customer's eyes.
 */
export function cardLineFor(
  state: CardMessageState,
  left: number,
  seed: number,
  custom: ShopCardMessages | undefined,
  lang: "en" | "ar",
  reward: string
): string {
  const poolState: CardMessageState = state === "oneLeft" ? "collecting" : state;
  const customLines = custom?.[poolState] ?? [];
  if (customLines.length > 0) {
    const index = Math.abs(Math.floor(seed)) % customLines.length;
    return renderCardTemplate(customLines[index], {
      count: left,
      stamps: stampsWord(left, lang),
      reward,
    });
  }
  return cardMessage(state, left, seed);
}
