import { createAdminClient } from "@/lib/supabase/server";

/**
 * Rows stamped before the counter was capped can sit above their target (8 of
 * 5). Bring one back to its target and log the correction, so the card reads
 * right and a redeem takes a full card down to zero.
 */
export async function repairOverTarget(input: {
  memberId: string;
  shopId: string;
  stamps: number;
  target: number;
}): Promise<number> {
  if (input.target <= 0 || input.stamps <= input.target) return input.stamps;

  const admin = createAdminClient();
  const { error } = await admin
    .from("members")
    .update({ stamps: input.target })
    .eq("id", input.memberId);

  if (error) {
    console.error("[stamps] clamp failed:", error.message);
    return input.stamps;
  }

  await admin.from("stamp_events").insert({
    shop_id: input.shopId,
    member_id: input.memberId,
    kind: "adjust",
    delta: input.target - input.stamps,
    idempotency_key: `clamp:${input.memberId}:${input.stamps}`,
    staff_label: "system",
  });

  return input.target;
}
