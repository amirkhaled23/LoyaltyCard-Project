import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { patchGoogleLoyaltyObject } from "@/lib/google-wallet";
import { recordVisit } from "@/lib/visits";

const undoSchema = z.object({
  memberId: z.string().uuid(),
  idempotencyKey: z.string().min(8).max(120),
});

/** Undo a redemption within the counter's 30-second window. */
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

  const parsed = undoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات ناقصة" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: member } = await admin
    .from("members")
    .select(
      "id, shop_id, name, phone, stamps, points, program, card_token, shops!inner(id, name, slug, brand_color, logo_url, reward_target, reward_label, reward_tiers, loyalty_mode, points_target)"
    )
    .eq("id", parsed.data.memberId)
    .eq("shop_id", session.shopId)
    .single();

  if (!member) {
    return NextResponse.json({ error: "الزبون ده مش موجود" }, { status: 404 });
  }

  const { data: shop } = await admin
    .from("shops")
    .select("reward_target")
    .eq("id", session.shopId)
    .single();

  const target = shop?.reward_target ?? 0;
  if (target <= 0) {
    return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
  }

  const undoKey = `undo:${parsed.data.idempotencyKey}`;

  const { error: eventError } = await admin.from("stamp_events").insert({
    shop_id: member.shop_id,
    member_id: member.id,
    kind: "adjust",
    delta: target,
    idempotency_key: undoKey,
    staff_label: "staff",
  });

  // 23505 = already undone with this key; return the current count untouched.
  if (eventError && eventError.code !== "23505") {
    return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
  }

  let stamps = member.stamps;
  if (!eventError) {
    const { data: updated, error: updateError } = await admin
      .from("members")
      .update({ stamps: member.stamps + target })
      .eq("id", member.id)
      .select("stamps")
      .single();
    if (updateError || !updated) {
      return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
    }
    stamps = updated.stamps;
    const shopRow = Array.isArray(member.shops) ? member.shops[0] : member.shops;
    after(() =>
      patchGoogleLoyaltyObject(
        {
          id: member.id,
          name: member.name,
          phone: member.phone,
          stamps,
          points: Number(member.points ?? 0) || 0,
          program: member.program,
          card_token: member.card_token,
        },
        {
          id: shopRow.id,
          name: shopRow.name,
          slug: shopRow.slug,
          brand_color: shopRow.brand_color,
          logo_url: shopRow.logo_url,
          reward_target: shopRow.reward_target,
          reward_label: shopRow.reward_label,
          reward_tiers: shopRow.reward_tiers,
          loyalty_mode: shopRow.loyalty_mode,
          points_target: shopRow.points_target,
        }
      ).catch(() => {})
    );
    await recordVisit({
      shopId: member.shop_id,
      memberId: member.id,
      kind: "undo",
      staffLabel: "staff",
    });
  }

  return NextResponse.json({ stamps, reward_target: target, undone: true });
}
