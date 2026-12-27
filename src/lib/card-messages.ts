/**
 * The small line under the reward name on the customer's card.
 *
 * Each state has a pool, and one line is picked from it by the card's own seed
 * so a refresh or a live update never changes the words mid-visit. In Arabic
 * the lines are Egyptian Arabic and playful; in English they are plain. The
 * line follows the card's language toggle, like every other word on the card.
 *
 * The lines carry the count only. The reward name is the hero line above them
 * and stays exactly as the shop typed it, so a Latin reward name never has to
 * sit inside an Arabic sentence.
 */
export type CardMessageState = "collecting" | "oneLeft" | "ready" | "used";

type Lang = "en" | "ar";

/** How Egyptians count stamps out loud. */
export function stampsAr(n: number): string {
  if (n === 1) return "ختم واحد";
  if (n === 2) return "ختمين";
  if (n >= 3 && n <= 10) return `${n} أختام`;
  return `${n} ختم`;
}

/** "1 stamp" / "3 stamps" */
function stampsEn(n: number): string {
  return n === 1 ? "1 stamp" : `${n} stamps`;
}

type Line = (left: number) => string;

const collecting: Record<Lang, Line[]> = {
  ar: [
    (left) => `فاضل ${stampsAr(left)} ومكافأتك في السكة`,
    (left) => `فاضل ${stampsAr(left)} بس وتقبض`,
    (left) => `اتحسبت، فاضل ${stampsAr(left)}`,
    (left) => `خدت ختم، فاضل ${stampsAr(left)}`,
    (left) => `قربت، فاضل ${stampsAr(left)}`,
    (left) => `لسه فاضل ${stampsAr(left)} وتبقى تمام`,
    (left) => `فاضل ${stampsAr(left)} ومكافأتك مستنياك`,
    (left) => `كمل، فاضل ${stampsAr(left)}`,
    (left) => `فاضل ${stampsAr(left)} على ما نوصلك`,
  ],
  en: [
    (left) => `${stampsEn(left)} to go`,
    (left) => `${stampsEn(left)} left`,
    (left) => `Just ${stampsEn(left)} to go`,
    (left) => `${stampsEn(left)} more to go`,
    (left) => `Only ${stampsEn(left)} left`,
    (left) => `${stampsEn(left)} to go until your reward`,
    (left) => `You are ${stampsEn(left)} away`,
    (left) => `${stampsEn(left)} to go, keep going`,
    (left) => `${stampsEn(left)} to go, almost there`,
  ],
};

const oneLeft: Record<Lang, Line[]> = {
  ar: [
    () => "ختم واحد بس وتقبض",
    () => "فاضل ختم واحد وهتاخدها",
    () => "آخر ختم وتبقى جاهزة",
    () => "قربت خلاص، ختم واحد",
    () => "ختم واحد كمان وتاخد مكافأتك",
    () => "هانت، ختم واحد بس",
    () => "باقي ختم واحد وتبقى جاهز",
    () => "خطوة واحدة وتاخدها",
    () => "آخر ختم في الطريق",
  ],
  en: [
    () => "1 stamp to go",
    () => "Just 1 stamp to go",
    () => "1 stamp left",
    () => "One more stamp to go",
    () => "One stamp and it is yours",
    () => "1 stamp away from your reward",
    () => "Nearly there, 1 stamp to go",
    () => "One last stamp",
    () => "1 stamp left, almost there",
  ],
};

const ready: Record<Lang, Line[]> = {
  ar: [
    () => "مبروك! مكافأتك جاهزة",
    () => "مكافأتك جاهزة، قول للموظف",
    () => "خلصت! مكافأتك مستنياك",
    () => "مبروك يا معلم، خد مكافأتك",
    () => "الختم الأخير جه، مكافأتك جاهزة",
    () => "مبروك! كملت الكارت",
    () => "مكافأتك جاهزة، ورّي الكود",
    () => "مبروك! استلم مكافأتك",
    () => "تمام! مكافأتك جاهزة",
  ],
  en: [
    () => "Your reward is ready",
    () => "Your reward is ready, show this card",
    () => "Reward unlocked",
    () => "All stamps collected, reward ready",
    () => "Your reward is waiting",
    () => "Reward ready, ask at the counter",
    () => "Your reward is ready to collect",
    () => "You did it, reward ready",
    () => "Reward ready for you",
  ],
};

const used: Record<Lang, Line[]> = {
  ar: [
    () => "خدت مكافأتك، نبدأ من جديد",
    () => "اتصرفت، كارت جديد على الطريق",
    () => "مبروك عليك، نبدأ من جديد",
    () => "مبروك، جاهزين للي بعده",
    () => "خدت مكافأتك، كمل من أول وجديد",
    () => "اتصرفت، يلا نبدأ من جديد",
    () => "مبروك، كارت جديد بدأ",
    () => "خلاص خدت مكافأتك، نبدأ من أول",
    () => "خدت مكافأتك، يلا نكمل تاني",
  ],
  en: [
    () => "Reward used, start again",
    () => "Reward used, a new card has started",
    () => "Reward claimed, start again",
    () => "Enjoy, your new card is ready",
    () => "Reward used, collect again from zero",
    () => "Done, start collecting again",
    () => "New card started, collect again",
    () => "Reward used, here we go again",
    () => "Reward used, ready for the next one",
  ],
};

const POOLS: Record<CardMessageState, Record<Lang, Line[]>> = {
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
 * pass a random seed for a one-off toast. `left` is how many stamps are still
 * missing.
 */
export function cardLine(
  state: CardMessageState,
  left: number,
  lang: Lang,
  seed: number
): string {
  const pool = POOLS[state][lang];
  const index = Math.abs(Math.floor(seed)) % pool.length;
  return pool[index](Math.max(0, left));
}
