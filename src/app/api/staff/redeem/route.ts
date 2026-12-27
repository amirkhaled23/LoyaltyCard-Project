import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { patchLoyaltyObjectInBackground } from "@/lib/wallet";
import { syncPass } from "@/lib/passlet";
import { recordVisit } from "@/lib/visits";
import { repairOverTarget } from "@/lib/stamps-server";

const redeemSchema = z.object({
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

  const parsed = redeemSchema.safeParse(body);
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

  // A card that ran past its target is pulled back first, so a redeem takes a
  // full card to zero instead of leaving the overshoot behind.
  const shopRow = Array.isArray(member.shops) ? member.shops[0] : member.shops;
  await repairOverTarget({
    memberId: member.id,
    shopId: member.shop_id,
    stamps: member.stamps,
    target: shopRow.reward_target,
  });

  const { data, error } = await admin.rpc("redeem_reward", {
    p_member_id: parsed.data.memberId,
    p_key: parsed.data.idempotencyKey,
  });

  if (error || !data || data.length === 0) {
    return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
  }

  const result = data[0] as { stamps: number; applied: boolean };
  const shop = Array.isArray(member.shops) ? member.shops[0] : member.shops;

  if (result.applied) {
    await recordVisit({
      shopId: session.shopId,
      memberId: parsed.data.memberId,
      kind: "redeem",
      staffLabel: "staff",
    });

    void patchLoyaltyObjectInBackground({
      memberId: parsed.data.memberId,
      stamps: result.stamps,
      rewardTarget: shop?.reward_target || 8,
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
          reward_target: shop?.reward_target || 8,
          reward_label: shop?.reward_label || "قهوة مجانية",
        }
      );
    } catch (err) {
      console.error("[Passlet] Redeem sync failed:", err);
    }
  }

  return NextResponse.json({
    stamps: result.stamps,
    applied: result.applied,
    reward_target: shop?.reward_target || 8,
  });
}
