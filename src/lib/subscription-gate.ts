import { getShopSubscription, type ShopSubscriptionState } from "@/lib/billing";

/**
 * Days an expired shop keeps working before anything is stopped. A shop must
 * never be locked out in the middle of service because a transfer landed a day
 * late, so the card keeps working for this long after the trial or the paid
 * period runs out.
 */
export const GRACE_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

export function graceEndsAt(state: ShopSubscriptionState): number {
  const base = state.paidUntil
    ? new Date(state.paidUntil).getTime()
    : new Date(state.trialEndsAt).getTime();
  return base + GRACE_DAYS * DAY_MS;
}

/** True only when the shop is past both the period and the grace days. */
export function isLockedOut(
  state: ShopSubscriptionState,
  nowMs: number = Date.now()
): boolean {
  if (state.status === "suspended") return true;
  if (!state.isExpired) return false;
  return nowMs > graceEndsAt(state);
}

export type { ShopSubscriptionState };
export { getShopSubscription };
