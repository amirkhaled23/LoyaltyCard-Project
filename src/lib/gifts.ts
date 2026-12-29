import { createAdminClient } from "@/lib/supabase/server";

/**
 * The gift model on a points card.
 *
 * The balance runs to the shop's target. The rungs below the target are gifts
 * along the way, there so a member does not stall halfway: taking one costs
 * nothing and the balance stays where it is. The rung at the target is the end
 * of the cycle: it is handed over once and the card starts again from zero.
 *
 * A gift is remembered in the visit log, which already records every stamp and
 * redemption. The last redemption that is not a gift is the cycle reset, so the
 * gifts logged after it are the ones taken in this cycle. No schema change, and
 * the rule re-arms itself exactly when the card resets.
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

/** Which gifts this member already took in the current cycle. */
export async function readGiftsTaken(memberId: string): Promise<number[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("visits")
    .select("kind, staff_label")
    .eq("member_id", memberId)
    .in("kind", ["gift", "redeem"])
    .order("created_at", { ascending: false })
    .limit(200);

  if (error || !data) {
    console.error("[gifts] read failed:", error?.message);
    return [];
  }

  const taken: number[] = [];
  for (const row of data) {
    const kind = String(row.kind ?? "");
    const label = String(row.staff_label ?? "");
    if (kind === "gift") {
      if (!label.startsWith(GIFT_PREFIX)) continue;
      const at = Number(label.slice(GIFT_PREFIX.length));
      if (Number.isFinite(at)) taken.push(Math.round(at));
      continue;
    }
    // The first redemption that is not a gift is the cycle reset: nothing older
    // than it counts for this cycle.
    if (kind === "redeem" && !label.startsWith(GIFT_PREFIX)) break;
  }

  return Array.from(new Set(taken));
}

/** Write the gift down. Returns false when the log refused it. */
export async function recordGift(input: {
  shopId: string;
  memberId: string;
  at: number;
}): Promise<boolean> {
  const admin = createAdminClient();
  const { error } = await admin.from("visits").insert({
    shop_id: input.shopId,
    member_id: input.memberId,
    kind: "gift",
    staff_label: giftLabel(input.at),
  });
  if (error) {
    console.error("[gifts] insert failed:", error.message);
    return false;
  }
  return true;
}
