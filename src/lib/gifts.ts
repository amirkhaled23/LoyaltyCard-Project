import { createAdminClient } from "@/lib/supabase/server";

/**
 * The gift model on a points card.
 *
 * The balance runs to the shop's target. The rungs below the target are gifts
 * along the way, there so a member does not stall halfway: taking one costs
 * nothing and the balance stays where it is. The rung at the target is the end
 * of the cycle: it is handed over once and the card starts again from zero.
 *
 * A gift is remembered in the event log every stamp and redemption already
 * lands in: an adjustment of zero whose label carries the rung. The last
 * redemption that is not a gift is the cycle reset, so the gifts logged after it
 * are the ones taken in this cycle. No schema change, and the rule re-arms
 * itself exactly when the card resets.
 */

export interface LadderTier {
  at: number;
  label: string;
}

const GIFT_PREFIX = "gift:";

/** The rungs below the shop's target: the gifts along the way. */
export function milestoneTiers(tiers: LadderTier[], target: number): LadderTier[] {
  return (tiers || [])
    .filter(
      (tier) =>
        Number.isFinite(tier?.at) && Math.round(tier.at) > 0 && Math.round(tier.at) < target
    )
    .map((tier) => ({ at: Math.round(tier.at), label: String(tier.label ?? "").trim() }))
    .sort((a, b) => a.at - b.at);
}

/** The reward the target hands over: the rung that sits on the target. */
export function targetRewardLabel(
  tiers: LadderTier[],
  target: number,
  fallback: string
): string {
  const onTarget = (tiers || []).filter(
    (tier) => Number.isFinite(tier?.at) && Math.round(tier.at) === target
  );
  const top = onTarget[onTarget.length - 1];
  const label = top ? String(top.label ?? "").trim() : "";
  return label || fallback;
}

export function giftLabel(at: number): string {
  return `${GIFT_PREFIX}${Math.round(at)}`;
}

/** Which gifts a member's event log says were already taken this cycle. */
export function giftsTakenFrom(
  rows: { kind?: unknown; staff_label?: unknown }[]
): number[] {
  const taken: number[] = [];
  for (const row of rows) {
    const kind = String(row.kind ?? "");
    const label = String(row.staff_label ?? "");
    const isGift = label.startsWith(GIFT_PREFIX);
    if (kind === "adjust" && isGift) {
      const at = Number(label.slice(GIFT_PREFIX.length));
      if (Number.isFinite(at)) taken.push(Math.round(at));
      continue;
    }
    // The first redemption that is not a gift is the cycle reset: nothing older
    // than it counts for this cycle.
    if (kind === "redeem" && !isGift) break;
  }

  return Array.from(new Set(taken));
}

/** Which gifts this member already took in the current cycle. */
export async function readGiftsTaken(memberId: string): Promise<number[]> {
  const admin = createAdminClient();
  // The event log every stamp and redemption already lands in: the visits table
  // this used first was never created on the live database.
  const { data, error } = await admin
    .from("stamp_events")
    .select("kind, staff_label")
    .eq("member_id", memberId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error || !data) {
    console.error("[gifts] read failed:", error?.message);
    return [];
  }

  return giftsTakenFrom(data as { kind?: unknown; staff_label?: unknown }[]);
}

/**
 * The same read, keyed by the card token so it can start at the same moment as
 * the card's other reads instead of waiting for the member row to come back.
 * One round trip fewer on the page a customer opens from a QR code.
 */
export async function readGiftsTakenForToken(token: string): Promise<number[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("stamp_events")
    .select("kind, staff_label, members!inner(card_token)")
    .eq("members.card_token", token)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error || !data) {
    console.error("[gifts] token read failed:", error?.message);
    return [];
  }

  return giftsTakenFrom(data as { kind?: unknown; staff_label?: unknown }[]);
}

/** Write the gift down. Returns false when the log refused it. */
export async function recordGift(input: {
  shopId: string;
  memberId: string;
  at: number;
  key: string;
}): Promise<boolean> {
  const admin = createAdminClient();
  // A gift moves nothing, so it is logged as an adjustment of zero carrying the
  // rung in its label. The event log's kind list has no room for a new value
  // without a schema change.
  const { error } = await admin.from("stamp_events").insert({
    shop_id: input.shopId,
    member_id: input.memberId,
    kind: "adjust",
    delta: 0,
    idempotency_key: input.key,
    staff_label: giftLabel(input.at),
  });
  if (error) {
    console.error("[gifts] insert failed:", error.message);
    return false;
  }
  return true;
}
