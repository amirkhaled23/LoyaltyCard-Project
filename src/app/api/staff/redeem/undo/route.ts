import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { patchGoogleLoyaltyObject } from "@/lib/google-wallet";
import {
  isAppleWalletEnabled,
  notifyAppleWalletMember,
} from "@/lib/apple-wallet";
import { parsePointsTarget, resolveProgram } from "@/lib/loyalty";
import { recordVisit } from "@/lib/visits";

const undoSchema = z.object({
  memberId: z.string().uuid(),
  idempotencyKey: z.string().min(8).max(120),
});

/** Undo a redemption exactly using the recorded stamp_events redemption delta. */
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
      "id, shop_id, name, phone, stamps, points, program, card_token, shops!inner(id, name, slug, brand_color, logo_url, reward_target, reward_label, reward_tiers, loyalty_mode, points_target, card_messages)"
    )
    .eq("id", parsed.data.memberId)
    .eq("shop_id", session.shopId)
    .single();

  if (!member) {
    return NextResponse.json({ error: "الزبون ده مش موجود" }, { status: 404 });
  }

  const shopRow = Array.isArray(member.shops) ? member.shops[0] : member.shops;
  const program = resolveProgram(shopRow.loyalty_mode, member.program);
  const origKey =
    program === "points"
      ? `points-redeem:${parsed.data.idempotencyKey}`
      : parsed.data.idempotencyKey;

  const { data: origEvent, error: lookupError } = await admin
    .from("stamp_events")
    .select("delta")
    .eq("shop_id", session.shopId)
    .eq("member_id", member.id)
    .eq("kind", "redeem")
    .eq("idempotency_key", origKey)
    .maybeSingle();

  if (lookupError) {
    return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
  }

  const restoreAmount = Math.abs(Number(origEvent?.delta) || 0);
  if (!origEvent || restoreAmount <= 0) {
    return NextResponse.json(
      { error: "لم يتم العثور على عملية الاستبدال الأصلية" },
      { status: 404 }
    );
  }

  const undoKey = `undo:${parsed.data.idempotencyKey}`;
  const staffLabel = session.staffName?.trim() || "staff";

  const { error: eventError } = await admin.from("stamp_events").insert({
    shop_id: member.shop_id,
    member_id: member.id,
    kind: "adjust",
    delta: restoreAmount,
    idempotency_key: undoKey,
    staff_label: staffLabel,
  });

  // 23505 = already undone with this key; return the current balance untouched.
  if (eventError && eventError.code !== "23505") {
    return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
  }

  const currentStamps = Math.max(0, Math.round(Number(member.stamps) || 0));
  const currentPoints = Math.max(0, Number(member.points ?? 0) || 0);
  let nextStamps = currentStamps;
  let nextPoints = currentPoints;

  if (!eventError) {
    const updatePatch =
      program === "points"
        ? { points: currentPoints + restoreAmount }
        : { stamps: currentStamps + restoreAmount };

    const { data: updated, error: updateError } = await admin
      .from("members")
      .update(updatePatch)
      .eq("id", member.id)
      .eq("shop_id", session.shopId)
      .select("stamps, points")
      .single();

    if (updateError || !updated) {
      await admin.from("stamp_events").delete().eq("idempotency_key", undoKey);
      return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
    }

    nextStamps = Math.max(0, Math.round(Number(updated.stamps) || 0));
    nextPoints = Math.max(0, Number(updated.points ?? 0) || 0);

    const bgTasks: Promise<unknown>[] = [
      patchGoogleLoyaltyObject(
        {
          id: member.id,
          name: member.name,
          phone: member.phone,
          stamps: nextStamps,
          points: nextPoints,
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
          card_messages: shopRow.card_messages,
        }
      ).catch(() => {}),
    ];
    if (isAppleWalletEnabled()) {
      bgTasks.push(
        notifyAppleWalletMember(member.id, { shopId: shopRow.id }).catch(() => {})
      );
    }
    after(() => Promise.allSettled(bgTasks));

    await recordVisit({
      shopId: member.shop_id,
      memberId: member.id,
      kind: "undo",
      staffLabel,
    });
  }

  return NextResponse.json({
    stamps: nextStamps,
    reward_target: shopRow.reward_target,
    ...(program === "points"
      ? { points: nextPoints, points_target: parsePointsTarget(shopRow.points_target) }
      : {}),
    undone: true,
  });
}
