/**
 * The quiet line under the reward name on the customer's card.
 *
 * One sentence per state. Nothing rotates and nothing is configurable: the
 * member reads the same words every time they open their card.
 */
export type CardMessageState = "collecting" | "oneLeft" | "ready" | "used";

/** How Egyptians count stamps out loud. */
export function stampsAr(n: number): string {
  if (n === 1) return "ختم واحد";
  if (n === 2) return "ختمين";
  if (n >= 3 && n <= 10) return `${n} أختام`;
  return `${n} ختم`;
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

/** "1 more stamp" / "3 more stamps" */
function moreStampsEn(n: number): string {
  return n === 1 ? "1 more stamp" : `${n} more stamps`;
}

/** The one line for a state. `left` is how many stamps are still missing. */
export function cardLine(
  state: CardMessageState,
  left: number,
  lang: "en" | "ar"
): string {
  const n = Math.max(0, left);
  if (state === "ready") {
    return lang === "ar" ? "مبروك، مكافأتك جاهزة" : "Your reward is ready";
  }
  if (state === "used") {
    return lang === "ar" ? "اتصرفت، نبدأ من جديد" : "Reward used, start again";
  }
  return lang === "ar" ? `فاضل ${stampsAr(n)}` : moreStampsEn(n);
}
