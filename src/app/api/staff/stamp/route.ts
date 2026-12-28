import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { patchLoyaltyObjectInBackground } from "@/lib/wallet";
import { syncPass } from "@/lib/passlet";
import { recordVisit } from "@/lib/visits";
import { clampStamps } from "@/lib/stamps";
import { repairOverTarget } from "@/lib/stamps-server";
import {
  parseMode,
  parseProgram,
  parseEgpPerPoint,
  parsePointsTarget,
  pointsForAmount,
} from "@/lib/loyalty";

const stampSchema = z.object({
  memberId: z.string().uuid(),
  idempotencyKey: z.string().min(8).max(120),
  /** What the customer spent. Points cards only; stamp cards ignore it. */
  amount: z.coerce.number().min(0).max(1000000).optional(),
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

  // Which card this member holds, and the shop's rate. Read on their own: a
  // database without the points migration stamps exactly as before.
  const { data: memberExtras } = await admin
    .from("members")
    .select("program, points")
    .eq("id", member.id)
    .maybeSingle();

  // What a tap earns follows the shop's mode, so a member who joined before a
  // switch earns the same way everyone else does.
  const { data: modeRow } = await admin
    .from("shops")
    .select("loyalty_mode")
    .eq("id", session.shopId)
    .maybeSingle();
  const shopMode = parseMode(modeRow?.loyalty_mode);
  const earnsPoints =
    shopMode === "both"
      ? parseProgram(memberExtras?.program) === "points"
      : shopMode === "points";

  if (earnsPoints) {
    const { data: loyalty } = await admin
      .from("shops")
      .select("loyalty_mode, egp_per_point, points_target")
      .eq("id", session.shopId)
      .maybeSingle();
    const egpPerPoint = parseEgpPerPoint(loyalty?.egp_per_point);
    const pointsTarget = parsePointsTarget(loyalty?.points_target);
    const current = Math.max(0, Number(memberExtras?.points ?? 0) || 0);
    const earned = pointsForAmount(Number(parsed.data.amount ?? 0), egpPerPoint);

    if (earned < 1) {
      return NextResponse.json(
        {
          error: `المبلغ أقل من نقطة واحدة — النقطة بـ ${egpPerPoint} جنيه`,
          applied: false,
          points: current,
          points_target: pointsTarget,
        },
        { status: 400 }
      );
    }

    // One key, one earn. The claim row is the same stamp_events row a stamp
    // writes, and its unique key is what refuses the second write: a double tap
    // or a retried request cannot award the same points twice.
    const claimKey = `${parsed.data.idempotencyKey}:points`;
    const { error: claimError } = await admin.from("stamp_events").insert({
      shop_id: session.shopId,
      member_id: member.id,
      kind: "stamp",
      delta: 1,
      idempotency_key: claimKey,
      staff_label: "staff",
    });

    if (claimError && claimError.code !== "23505") {
      console.error("[points] claim failed:", claimError.message);
      return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
    }

    if (claimError) {
      // This exact tap was already awarded. Report the real balance and change
      // nothing, so a retry reads like the first request, not a second earn.
      const { data: fresh } = await admin
        .from("members")
        .select("points")
        .eq("id", member.id)
        .maybeSingle();
      const balance = Math.max(0, Number(fresh?.points ?? 0) || 0);
      return NextResponse.json({
        points: balance,
        points_target: pointsTarget,
        awarded: 0,
        reward_ready: balance >= pointsTarget,
        applied: false,
        needs_confirm: false,
        duplicate: true,
      });
    }

    // Add the points on top of what the row holds right now, and only while it
    // still holds the balance we read. A concurrent earn re-reads and retries
    // instead of writing a number computed from a stale balance.
    let base = current;
    let next = current;
    let saved = false;
    for (let attempt = 0; attempt < 4 && !saved; attempt += 1) {
      const guarded = admin
        .from("members")
        .update({ points: base + earned })
        .eq("id", member.id)
        .eq("shop_id", session.shopId);
      const { data: updated, error: pointsError } = await (base > 0
        ? guarded.eq("points", base)
        : guarded.or("points.is.null,points.eq.0")
      )
        .select("points")
        .maybeSingle();

      if (!pointsError && updated) {
        next = Math.max(0, Number(updated.points ?? 0) || 0);
        saved = true;
        break;
      }
      if (pointsError) {
        console.error("[points] update failed:", pointsError.message);
      }
      const { data: fresh } = await admin
        .from("members")
        .select("points")
        .eq("id", member.id)
        .maybeSingle();
      base = Math.max(0, Number(fresh?.points ?? 0) || 0);
    }

    if (!saved) {
      // Nothing was awarded, so release the key: a retry may earn for real.
      await admin.from("stamp_events").delete().eq("idempotency_key", claimKey);
      return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
    }

    await recordVisit({
      shopId: session.shopId,
      memberId: member.id,
      kind: "stamp",
      staffLabel: "staff",
    });

    // The pass counts points too, in the shop's own unit: POINTS 333 / 500.
    try {
      await syncPass(
        {
          id: member.id,
          name: member.name,
          stamps: member.stamps,
          card_token: member.card_token,
          created_at: member.created_at,
          passlet_pass_id: member.passlet_pass_id,
          passlet_revision: member.passlet_revision,
          points: next,
          program: "points",
        },
        {
          id: shopRow.id,
          name: shopRow.name,
          slug: shopRow.slug,
          brand_color: shopRow.brand_color,
          logo_url: shopRow.logo_url,
          reward_target: rewardTarget,
          reward_label: shopRow.reward_label,
          mode: "points",
          points_target: pointsTarget,
        },
        { notify: "stamp" }
      );
    } catch (err) {
      console.error("[Passlet] Points sync failed:", err);
    }

    return NextResponse.json({
      points: next,
      points_target: pointsTarget,
      awarded: earned,
      reward_ready: next >= pointsTarget,
      applied: true,
      needs_confirm: false,
    });
  }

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
          mode: shopMode === "points" || (shopMode === "both" && earnsPoints) ? "points" : "stamps",
        },
        // A stamp is the one moment worth a lock-screen line.
        { notify: "stamp" }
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
