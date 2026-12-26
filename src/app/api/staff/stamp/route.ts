import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { patchLoyaltyObjectInBackground } from "@/lib/wallet";
import { syncPass } from "@/lib/passlet";
import { recordVisit } from "@/lib/visits";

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
      "id, shop_id, name, card_token, created_at, passlet_pass_id, passlet_revision, shops!inner(id, name, slug, brand_color, logo_url, reward_target, reward_label)"
    )
    .eq("id", parsed.data.memberId)
    .eq("shop_id", session.shopId)
    .single();

  if (!member) {
    return NextResponse.json({ error: "الزبون ده مش موجود" }, { status: 404 });
  }

  const { data, error } = await admin.rpc("apply_stamp", {
    p_member_id: parsed.data.memberId,
    p_key: parsed.data.idempotencyKey,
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
    const shop = Array.isArray(member.shops) ? member.shops[0] : member.shops;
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

  return NextResponse.json(result);
}
