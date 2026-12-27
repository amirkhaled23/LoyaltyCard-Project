import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { patchLoyaltyObjectInBackground } from "@/lib/wallet";
import { syncPass } from "@/lib/passlet";
import { recordVisit } from "@/lib/visits";
import { clampStamps } from "@/lib/stamps";
import { repairOverTarget } from "@/lib/stamps-server";

const stampSchema = z.object({
  memberId: z.string().uuid(),
  idempotencyKey: z.string().min(8).max(120),
});

export async function POST(request: Request) {
  const session = await getStaffSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const parsed = stampSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات ناقصة" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: member } = await admin
    .from("members")
    .select(
      "id, shop_id, name, stamps, card_token, created_at, passlet_pass_id, passlet_revision, shops!inner(id, name, slug, brand_color, logo_url, reward_target, reward_label)"
    )
    .eq("id", parsed.data.memberId)
    .eq("shop_id", session.shopId)
    .single();

  if (!member) {
    return NextResponse.json({ error: "الزبون ده مش موجود" }, { status: 404 });
  }

  const shopRow = Array.isArray(member.shops) ? member.shops[0] : member.shops;
  const rewardTarget = shopRow.reward_target;

  // A full card takes no more stamps: the reward has to be redeemed first.
  // Rows that ran past their target before this cap existed are brought back to
  // it here, so the number on the card and the counter agree again.
  const currentStamps = await repairOverTarget({
    memberId: member.id,
    shopId: member.shop_id,
    stamps: member.stamps,
    target: rewardTarget,
  });

  if (currentStamps >= rewardTarget) {
    return NextResponse.json({
      stamps: currentStamps,
      reward_target: rewardTarget,
      reward_ready: true,
      applied: false,
      needs_confirm: false,
    });
  }

  // One tap is one stamp. apply_stamp's 60-second double-stamp guard is what
  // used to swallow a second stamp and answer needs_confirm; the ":confirm"
  // suffix is the function's own override, so stamping works whether or not the
  // database has been migrated to the guard-free version.
  const { data, error } = await admin.rpc("apply_stamp", {
    p_member_id: parsed.data.memberId,
    p_key: `${parsed.data.idempotencyKey}:confirm`,
    p_staff: "staff",
  });

  if (error || !data || data.length === 0) {
    return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
  }

  const result = data[0] as {
    stamps: number;
    reward_target: number;
    reward_ready: boolean;
    applied: boolean;
    needs_confirm: boolean;
  };

  if (result.applied) {
    const shop = shopRow;
    await recordVisit({
      shopId: session.shopId,
      memberId: parsed.data.memberId,
      kind: "stamp",
      staffLabel: "staff",
    });
    void patchLoyaltyObjectInBackground({
      memberId: parsed.data.memberId,
      stamps: result.stamps,
      rewardTarget: result.reward_target,
      rewardLabel: shop?.reward_label || "قهوة مجانية",
    });

    try {
      await syncPass(
        {
          id: member.id,
          name: member.name,
          stamps: result.stamps,
          card_token: member.card_token,
          created_at: member.created_at,
          passlet_pass_id: member.passlet_pass_id,
          passlet_revision: member.passlet_revision,
        },
        {
          id: shop.id,
          name: shop.name,
          slug: shop.slug,
          brand_color: shop.brand_color,
          logo_url: shop.logo_url,
          reward_target: result.reward_target,
          reward_label: shop.reward_label,
        }
      );
    } catch (err) {
      console.error("[Passlet] Stamp sync failed:", err);
    }
  }

  // Two stamps landing at once can still overshoot the target; pull the row
  // back and report the count the card actually has.
  if (result.stamps > rewardTarget) {
    const fixed = await repairOverTarget({
      memberId: member.id,
      shopId: member.shop_id,
      stamps: result.stamps,
      target: rewardTarget,
    });
    return NextResponse.json({
      ...result,
      stamps: clampStamps(fixed, rewardTarget),
      reward_ready: true,
      applied: false,
    });
  }

  return NextResponse.json(result);
}
