/**
 * Two different voices, split on purpose.
 *
 * The card itself is English. The small line under the reward name is one plain
 * sentence per state, never Arabic, whatever the language toggle does.
 *
 * The banner that flashes at the top of the card right after a stamp is the one
 * place with Egyptian Arabic: playful, nine lines per state, picked by a seed so
 * it never changes while it is on screen. Errors and a refused stamp stay plain.
 */
export type CardMessageState = "collecting" | "oneLeft" | "ready" | "used";

/** How Egyptians count stamps out loud. */
export function stampsAr(n: number): string {
  if (n === 1) return "ختم واحد";
  if (n === 2) return "ختمين";
  if (n >= 3 && n <= 10) return `${n} أختام`;
  return `${n} ختم`;
}

/** "1 more stamp" / "4 more stamps" */
function moreStampsEn(n: number): string {
  return n === 1 ? "1 more stamp" : `${n} more stamps`;
}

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
 * The one line under the reward name. English, always: the card never speaks
 * Arabic here. `left` is how many stamps are still missing.
 */
export function cardLine(state: CardMessageState, left: number): string {
  if (state === "ready") return "Your reward is ready";
  if (state === "used") return "Reward used, start again";
  return moreStampsEn(Math.max(0, left));
}

type Line = (left: number) => string;

const toastCollecting: Line[] = [
  (left) => `فاضل ${stampsAr(left)} ومكافأتك في السكة`,
  (left) => `فاضل ${stampsAr(left)} بس وتقبض`,
  (left) => `اتحسبت، فاضل ${stampsAr(left)}`,
  (left) => `خدت ختم، فاضل ${stampsAr(left)}`,
  (left) => `قربت، فاضل ${stampsAr(left)}`,
  (left) => `لسه فاضل ${stampsAr(left)} وتبقى تمام`,
  (left) => `فاضل ${stampsAr(left)} ومكافأتك مستنياك`,
  (left) => `كمل، فاضل ${stampsAr(left)}`,
  (left) => `فاضل ${stampsAr(left)} على ما نوصلك`,
];

const toastOneLeft: Line[] = [
  () => "ختم واحد بس وتقبض",
  () => "فاضل ختم واحد وهتاخدها",
  () => "آخر ختم وتبقى جاهزة",
  () => "قربت خلاص، ختم واحد",
  () => "ختم واحد كمان وتاخد مكافأتك",
  () => "هانت، ختم واحد بس",
  () => "باقي ختم واحد وتبقى جاهز",
  () => "خطوة واحدة وتاخدها",
  () => "آخر ختم في الطريق",
];

const toastReady: Line[] = [
  () => "مبروك! مكافأتك جاهزة",
  () => "مكافأتك جاهزة، قول للموظف",
  () => "خلصت! مكافأتك مستنياك",
  () => "مبروك يا معلم، خد مكافأتك",
  () => "الختم الأخير جه، مكافأتك جاهزة",
  () => "مبروك! كملت الكارت",
  () => "مكافأتك جاهزة، ورّي الكود",
  () => "مبروك! استلم مكافأتك",
  () => "تمام! مكافأتك جاهزة",
];

const toastUsed: Line[] = [
  () => "خدت مكافأتك، نبدأ من جديد",
  () => "اتصرفت، كارت جديد على الطريق",
  () => "مبروك عليك، نبدأ من جديد",
  () => "مبروك، جاهزين للي بعده",
  () => "خدت مكافأتك، كمل من أول وجديد",
  () => "اتصرفت، يلا نبدأ من جديد",
  () => "مبروك، كارت جديد بدأ",
  () => "خلاص خدت مكافأتك، نبدأ من أول",
  () => "خدت مكافأتك، يلا نكمل تاني",
];

const TOAST_POOLS: Record<CardMessageState, Line[]> = {
  collecting: toastCollecting,
  oneLeft: toastOneLeft,
  ready: toastReady,
  used: toastUsed,
};

/**
 * The Egyptian banner shown right after a stamp or a redeem. Same seed in, same
 * words out, so it does not flicker while it is on screen.
 */
export function toastLine(
  state: CardMessageState,
  left: number,
  seed: number
): string {
  const pool = TOAST_POOLS[state];
  const index = Math.abs(Math.floor(seed)) % pool.length;
  return pool[index](Math.max(0, left));
}
