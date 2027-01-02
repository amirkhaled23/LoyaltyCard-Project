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

/** Undo one earn (stamp or points) exactly from its recorded stamp_events row(s). */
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
      "id, shop_id, name, phone, stamps, lifetime_stamps, points, program, card_token, shops!inner(id, name, slug, brand_color, logo_url, reward_target, reward_label, reward_tiers, loyalty_mode, points_target, card_messages)"
    )
    .eq("id", parsed.data.memberId)
    .eq("shop_id", session.shopId)
    .single();

  if (!member) {
    return NextResponse.json({ error: "الزبون ده مش موجود" }, { status: 404 });
  }

  const shopRow = Array.isArray(member.shops) ? member.shops[0] : member.shops;
  const program = resolveProgram(shopRow.loyalty_mode, member.program);
  const candidateKeys =
    program === "points"
      ? [`${parsed.data.idempotencyKey}:points`]
      : [
          `${parsed.data.idempotencyKey}:confirm`,
          `${parsed.data.idempotencyKey}:hh2:confirm`,
          parsed.data.idempotencyKey,
        ];

  const { data: origEvents, error: lookupError } = await admin
    .from("stamp_events")
    .select("delta")
    .eq("shop_id", session.shopId)
    .eq("member_id", member.id)
    .eq("kind", "stamp")
    .in("idempotency_key", candidateKeys);

  if (lookupError) {
    return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
  }

  const exactDelta = (origEvents || []).reduce(
    (sum, ev) => sum + Math.max(0, Number(ev.delta) || 0),
    0
  );
  if (exactDelta <= 0) {
    return NextResponse.json(
      { error: "لم يتم العثور على العملية الأصلية" },
      { status: 404 }
    );
  }

  const undoKey = `undo:${parsed.data.idempotencyKey}`;
  const staffLabel = session.staffName?.trim() || "staff";

  const { error: eventError } = await admin.from("stamp_events").insert({
    shop_id: member.shop_id,
    member_id: member.id,
    kind: "adjust",
    delta: -exactDelta,
    idempotency_key: undoKey,
    staff_label: staffLabel,
  });

  // 23505 = this earn was already undone; return the current balance untouched.
  if (eventError && eventError.code !== "23505") {
    return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
  }

  const currentStamps = Math.max(0, Math.round(Number(member.stamps) || 0));
  const currentPoints = Math.max(0, Number(member.points ?? 0) || 0);
  const currentLifetime = Math.max(
    0,
    Math.round(Number((member as { lifetime_stamps?: unknown }).lifetime_stamps ?? 0) || 0)
  );
  let nextStamps = currentStamps;
  let nextPoints = currentPoints;

  if (!eventError) {
    const nextLifetime = Math.max(0, currentLifetime - exactDelta);
    const updatePatch =
      program === "points"
        ? { points: Math.max(0, currentPoints - exactDelta), lifetime_stamps: nextLifetime }
        : { stamps: Math.max(0, currentStamps - exactDelta), lifetime_stamps: nextLifetime };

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
          lifetime_stamps: nextLifetime,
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
    ...(program === "points"
      ? { points: nextPoints, points_target: parsePointsTarget(shopRow.points_target) }
      : {}),
    undone: true,
    delta: exactDelta,
  });
}
