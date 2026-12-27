/**
 * What the counter sees the moment a stamp or a reward moves. Egyptian Arabic
 * on purpose: it is the shop's own voice at the till, while the customer's card
 * stays in whatever language it is set to.
 *
 * The count always comes from what the server returned, never from what this
 * screen hoped, and the numbers follow how Egyptians count stamps out loud.
 */
export function stampsLeftAr(n: number): string {
  if (n === 1) return "ختم واحد";
  if (n === 2) return "ختمين";
  if (n >= 3 && n <= 10) return `${n} أختام`;
  return `${n} ختم`;
}

export const stampToast = {
  /** A stamp landed and the card is still short of its reward. */
  added: (left: number) => `اتحسبت، فاضل ${stampsLeftAr(left)}`,
  /** This stamp completed the card. */
  goal: "مبروك! المكافأة جاهزة",
  /** The card was already full, so the stamp was refused. */
  cardFull: "الكارت كامل، اصرف المكافأة الأول",
  /** A reward was redeemed and the card started over. */
  redeemed: "اتصرفت، نبدأ من جديد",
  /** A redemption was undone. */
  rewardUndone: "رجّعنا المكافأة",
  /** Offline: the stamp is counted here and will sync later. */
  queued: (left: number) =>
    left > 0 ? `هيتحسب لما النت يرجع — فاضل ${stampsLeftAr(left)}` : "هيتحسب لما النت يرجع",
  // Errors stay plain: no jokes when something went wrong.
  stampFailed: "مقدرناش نسجل الختم، جرّب تاني",
  redeemFailed: "مقدرناش نصرف المكافأة، جرّب تاني",
  notReady: "الكارت لسه مكملش، مينفعش تصرف",
  network: "النت قطع، جرّب تاني",
  undoRedeemFailed: "مقدرناش نرجّع المكافأة، جرّب تاني",
};
