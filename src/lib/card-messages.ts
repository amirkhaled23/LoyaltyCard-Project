/**
 * The small line on the customer's card, in the shop's own voice: Egyptian
 * Arabic, playful, and never the same sentence every visit. Each state has a
 * pool; one line is picked from it and stays put for that card, so a refresh or
 * a live update does not make the words flicker.
 *
 * The lines carry the count only. The reward name is the hero line above them,
 * so a Latin reward name never has to sit inside an Arabic sentence.
 */
export type CardMessageState = "collecting" | "oneLeft" | "ready" | "used";

/** How Egyptians count stamps out loud. */
export function stampsAr(n: number): string {
  if (n === 1) return "ختم واحد";
  if (n === 2) return "ختمين";
  if (n >= 3 && n <= 10) return `${n} أختام`;
  return `${n} ختم`;
}

const collecting = [
  (left: number) => `فاضل ${stampsAr(left)} وكوبايتك في السكة`,
  (left: number) => `فاضل ${stampsAr(left)} بس وتقبض`,
  (left: number) => `اتحسبت، فاضل ${stampsAr(left)}`,
  (left: number) => `خدت ختم، فاضل ${stampsAr(left)}`,
  (left: number) => `قربت، فاضل ${stampsAr(left)}`,
  (left: number) => `لسه فاضل ${stampsAr(left)} وتبقى تمام`,
  (left: number) => `فاضل ${stampsAr(left)} ومكافأتك مستنياك`,
  (left: number) => `كمل، فاضل ${stampsAr(left)}`,
  (left: number) => `فاضل ${stampsAr(left)} على ما نوصلك`,
];

const oneLeft = [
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

const ready = [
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

const used = [
  () => "خدت مكافأتك، نبدأ من جديد",
  () => "اتصرفت، كارت جديد على الطريق",
  () => "بالهنا والشفا، نبدأ من جديد",
  () => "مبروك، جاهزين للي بعده",
  () => "خدت مكافأتك، كمل من أول وجديد",
  () => "اتصرفت، يلا نبدأ من جديد",
  () => "بالهنا، كارت جديد بدأ",
  () => "خلاص خدت مكافأتك، نبدأ من أول",
  () => "خدت مكافأتك، يلا نكمل تاني",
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
