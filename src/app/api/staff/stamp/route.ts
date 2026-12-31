import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { patchLoyaltyObjectInBackground } from "@/lib/wallet";
import {
  detectUnlockedReward,
  isGoogleWalletEnabled,
  patchGoogleLoyaltyObject,
} from "@/lib/google-wallet";
import {
  isAppleWalletEnabled,
  notifyAppleWalletMember,
} from "@/lib/apple-wallet";
import { cardMessageState, toastLine } from "@/lib/card-messages";
import { syncPass } from "@/lib/passlet";
import { recordVisit } from "@/lib/visits";
import {
  parseMode,
  parseProgram,
  parseEgpPerPoint,
  parsePointsTarget,
  pointsForAmount,
} from "@/lib/loyalty";
import { isHappyHourActive, parseHappyHour } from "@/lib/shop-extras";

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
      "id, shop_id, name, phone, stamps, program, points, card_token, created_at, passlet_pass_id, passlet_revision, shops!inner(id, name, slug, brand_color, logo_url, reward_target, reward_label, reward_tiers, loyalty_mode, egp_per_point, points_target, latitude, longitude, card_messages)"
    )
    .eq("id", parsed.data.memberId)
    .eq("shop_id", session.shopId)
    .single();

  if (!member) {
    return NextResponse.json({ error: "الزبون ده مش موجود" }, { status: 404 });
  }

  const shopRow = Array.isArray(member.shops) ? member.shops[0] : member.shops;
  const shopExtras = shopRow as {
    loyalty_mode?: unknown;
    egp_per_point?: unknown;
    points_target?: unknown;
    latitude?: number | string | null;
    longitude?: number | string | null;
    card_messages?: unknown;
  };
  const staffLabel = session.staffName?.trim() || "staff";
  const happyHourOn = isHappyHourActive(parseHappyHour(shopExtras.card_messages));
  const multiplier = happyHourOn ? 2 : 1;
  const rewardTarget = shopRow.reward_target;
  const memberExtras = member as { program?: unknown; points?: unknown };
  const shopMode = parseMode(shopExtras.loyalty_mode);
  const earnsPoints =
    shopMode === "both"
      ? parseProgram(memberExtras?.program) === "points"
      : shopMode === "points";

  if (earnsPoints) {
    const egpPerPoint = parseEgpPerPoint(shopExtras.egp_per_point);
    const pointsTarget = parsePointsTarget(shopExtras.points_target);
    const current = Math.max(0, Number(memberExtras?.points ?? 0) || 0);
    const baseEarned = pointsForAmount(Number(parsed.data.amount ?? 0), egpPerPoint);
    const earned = baseEarned * multiplier;
    // A card never banks past its target: this spend fills the card, pays the
    // reward in the same request and starts the member again at zero.
    // Points keep accumulating past the target: the reward becomes ready at the
    // target and the redeem takes the target off the balance, leaving the rest.
    // Stamps are the ones that stop at the card's edge.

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
      delta: earned,
      idempotency_key: claimKey,
      staff_label: staffLabel,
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
      const targetPoints = base + earned;
      const guarded = admin
        .from("members")
        .update({ points: targetPoints, last_visit_at: new Date().toISOString() })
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

    // The visit log is bookkeeping for the owner's numbers, not part of the
    // answer: it lands after the reply so the counter does not wait for it.
    after(() =>
      recordVisit({
        shopId: session.shopId,
        memberId: member.id,
        kind: "stamp",
        staffLabel,
      }).catch(() => {})
    );

    const unlockedRewardLabel = detectUnlockedReward({
      prevCount: base,
      nextCount: next,
      target: pointsTarget,
      rewardLabel: shopRow.reward_label,
      rewardTiers: shopRow.reward_tiers,
    });
    after(() =>
      patchGoogleLoyaltyObject(
        {
          id: member.id,
          name: member.name,
          phone: member.phone,
          stamps: member.stamps,
          points: next,
          program: "points",
          card_token: member.card_token,
        },
        {
          id: shopRow.id,
          name: shopRow.name,
          slug: shopRow.slug,
          brand_color: shopRow.brand_color,
          logo_url: shopRow.logo_url,
          reward_target: rewardTarget,
          reward_label: shopRow.reward_label,
          reward_tiers: shopRow.reward_tiers,
          loyalty_mode: shopMode,
          points_target: pointsTarget,
          latitude: shopExtras.latitude ?? null,
          longitude: shopExtras.longitude ?? null,
          card_messages: shopExtras.card_messages,
        },
        { unlockedRewardLabel, notify: "stamp" }
      ).catch(() => {})
    );

    // Native Apple Wallet push (points earn).
    if (isAppleWalletEnabled()) {
      const appleMsg = unlockedRewardLabel
        ? `مبروك! مكافأتك جاهزة في ${shopRow.name}: ${unlockedRewardLabel}`
        : toastLine(
            cardMessageState(next, pointsTarget),
            Math.max(0, pointsTarget - next),
            Date.now(),
            null,
            "points",
            "ar"
          );
      after(() =>
        notifyAppleWalletMember(member.id, {
          shopId: shopRow.id,
          message: appleMsg,
        }).catch(() => {})
      );
    }

    // The pass counts points too, in the shop's own unit: POINTS 333 / 500.
    // Only call Passlet when this member has a legacy Passlet pass or native
    // wallets are not both enabled.
    if (member.passlet_pass_id || !isAppleWalletEnabled() || !isGoogleWalletEnabled()) {
      after(async () => {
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
      });
    }

    return NextResponse.json({
      points: next,
      points_target: pointsTarget,
      awarded: earned,
      reward_ready: next >= pointsTarget,
      applied: true,
      needs_confirm: false,
      reward_issued: false,
      happy_hour: happyHourOn,
    });
  }

  // A stamp card stops at its target: a member on a full card takes no more
  // stamps, so a card can never read 9 of 8. The reward is handed over and
  // redeemed by staff, and that is what clears the card.
  const stampsNow = Math.max(0, Math.round(Number(member.stamps) || 0));
  if (stampsNow >= rewardTarget) {
    return NextResponse.json({
      stamps: stampsNow,
      reward_target: rewardTarget,
      reward_ready: true,
      applied: false,
      needs_confirm: false,
      reward_issued: false,
      full: true,
      happy_hour: happyHourOn,
    });
  }

  // One tap is one stamp (or 2 during Happy Hour, always capped at rewardTarget).
  const { data, error } = await admin.rpc("apply_stamp", {
    p_member_id: parsed.data.memberId,
    p_key: `${parsed.data.idempotencyKey}:confirm`,
    p_staff: staffLabel,
  });

  if (error || !data || data.length === 0) {
    return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
  }

  let result = data[0] as {
    stamps: number;
    reward_target: number;
    reward_ready: boolean;
    applied: boolean;
    needs_confirm: boolean;
    reward_issued?: boolean;
    reward_label?: string | null;
  };
  let appliedCount = result.applied ? 1 : 0;

  if (happyHourOn && result.applied && result.stamps < rewardTarget) {
    const { data: bonusData } = await admin.rpc("apply_stamp", {
      p_member_id: parsed.data.memberId,
      p_key: `${parsed.data.idempotencyKey}:hh2:confirm`,
      p_staff: staffLabel,
    });
    const bonusRow = Array.isArray(bonusData)
      ? (bonusData[0] as typeof result | undefined)
      : undefined;
    if (bonusRow && bonusRow.applied) {
      result = bonusRow;
      appliedCount += 1;
    }
  }

  if (result.applied) {
    const shop = shopRow;
    after(() =>
      recordVisit({
        shopId: session.shopId,
        memberId: parsed.data.memberId,
        kind: "stamp",
        staffLabel,
      }).catch(() => {})
    );
    void patchLoyaltyObjectInBackground({
      memberId: parsed.data.memberId,
      stamps: result.stamps,
      rewardTarget: result.reward_target,
      rewardLabel: shop?.reward_label || "قهوة مجانية",
    });

    const unlockedRewardLabel = detectUnlockedReward({
      prevCount: stampsNow,
      nextCount: result.stamps,
      target: result.reward_target,
      rewardLabel: shop.reward_label,
      rewardTiers: shop.reward_tiers,
    });
    after(() =>
      patchGoogleLoyaltyObject(
        {
          id: member.id,
          name: member.name,
          phone: member.phone,
          stamps: result.stamps,
          points: Math.max(0, Number(memberExtras?.points ?? 0) || 0),
          program: "stamps",
          card_token: member.card_token,
        },
        {
          id: shop.id,
          name: shop.name,
          slug: shop.slug,
          brand_color: shop.brand_color,
          logo_url: shop.logo_url,
          reward_target: result.reward_target,
          reward_label: shop.reward_label,
          reward_tiers: shop.reward_tiers,
          loyalty_mode: shopMode,
          latitude: shopExtras.latitude ?? null,
          longitude: shopExtras.longitude ?? null,
          card_messages: shopExtras.card_messages,
        },
        { unlockedRewardLabel, notify: "stamp" }
      ).catch(() => {})
    );

    // Native Apple Wallet push (stamp earn).
    if (isAppleWalletEnabled()) {
      const appleMsg = unlockedRewardLabel
        ? `مبروك! مكافأتك جاهزة في ${shop.name}: ${unlockedRewardLabel}`
        : toastLine(
            cardMessageState(result.stamps, result.reward_target),
            Math.max(0, result.reward_target - result.stamps),
            Date.now(),
            null,
            "stamps",
            "ar"
          );
      after(() =>
        notifyAppleWalletMember(member.id, {
          shopId: shop.id,
          message: appleMsg,
        }).catch(() => {})
      );
    }

    if (member.passlet_pass_id || !isAppleWalletEnabled() || !isGoogleWalletEnabled()) {
      after(async () => {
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
      });
    }
  }

  return NextResponse.json({
    ...result,
    happy_hour: happyHourOn && appliedCount >= 2,
    awarded: appliedCount,
  });
}
