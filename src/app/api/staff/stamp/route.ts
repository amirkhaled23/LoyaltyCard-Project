import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { patchLoyaltyObjectInBackground } from "@/lib/wallet";
import {
  detectUnlockedReward,
  patchGoogleLoyaltyObject,
} from "@/lib/google-wallet";
import {
  isAppleWalletEnabled,
  notifyAppleWalletMember,
} from "@/lib/apple-wallet";
import {
  cardMessageState,
  rewardReadyWalletMessage,
  toastLine,
  vipUpgradeMessage,
} from "@/lib/card-messages";
import { recordVisit } from "@/lib/visits";
import { dayKey, todayKey } from "@/lib/analytics";
import {
  parseMode,
  parseProgram,
  parseEgpPerPoint,
  parsePointsTarget,
  pointsForAmount,
} from "@/lib/loyalty";
import {
  formatStaffBranch,
  isHappyHourActive,
  parseAntiFraud,
  parseHappyHour,
  parseNotificationLang,
  parseVipTiers,
  resolveVipTier,
} from "@/lib/shop-extras";

const stampSchema = z.object({
  memberId: z.string().uuid(),
  idempotencyKey: z.string().min(8).max(120),
  /** What the customer spent. Points cards only; stamp cards ignore it. */
  amount: z.coerce.number().min(0).max(1000000).optional(),
  /** Optional branch name when the shop runs multiple branches. */
  branchName: z.string().trim().max(40).optional(),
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
      "id, shop_id, name, phone, stamps, lifetime_stamps, program, points, card_token, created_at, shops!inner(id, name, slug, brand_color, logo_url, reward_target, reward_label, reward_tiers, loyalty_mode, egp_per_point, points_target, latitude, longitude, card_messages)"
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
  const staffLabel = formatStaffBranch(
    session.staffName?.trim() || "staff",
    parsed.data.branchName
  );
  const happyHourOn = isHappyHourActive(parseHappyHour(shopExtras.card_messages));
  const multiplier = happyHourOn ? 2 : 1;
  const rewardTarget = shopRow.reward_target;
  const memberExtras = member as {
    program?: unknown;
    points?: unknown;
    lifetime_stamps?: unknown;
  };
  const shopMode = parseMode(shopExtras.loyalty_mode);
  const earnsPoints =
    shopMode === "both"
      ? parseProgram(memberExtras?.program) === "points"
      : shopMode === "points";
  const notifLang = parseNotificationLang(shopExtras.card_messages);
  const vipCfg = parseVipTiers(
    shopExtras.card_messages,
    earnsPoints ? "points" : "stamps"
  );
  const currentBalanceForFallback = earnsPoints
    ? Math.max(0, Number(memberExtras?.points ?? 0) || 0)
    : Math.max(0, Math.round(Number(member.stamps) || 0));
  const prevLifetime = Math.max(
    currentBalanceForFallback,
    Math.round(Number(memberExtras?.lifetime_stamps ?? 0) || 0)
  );

  // Server-enforced Anti-Fraud check (skipped if this exact idempotency key was
  // already applied, so retried offline syncs return duplicate cleanly).
  const antiFraud = parseAntiFraud(shopExtras.card_messages);
  if (
    antiFraud.enabled &&
    (antiFraud.cooldownMinutes > 0 || antiFraud.maxPerDay > 0)
  ) {
    const keyCandidate = earnsPoints
      ? `${parsed.data.idempotencyKey}:points`
      : `${parsed.data.idempotencyKey}:confirm`;
    const { data: existingClaim } = await admin
      .from("stamp_events")
      .select("id")
      .eq("idempotency_key", keyCandidate)
      .maybeSingle();

    if (!existingClaim) {
      const lookbackMs = Math.max(
        26 * 60 * 60 * 1000,
        antiFraud.cooldownMinutes * 60_000
      );
      const sinceIso = new Date(Date.now() - lookbackMs).toISOString();
      const { data: recentEvents } = await admin
        .from("stamp_events")
        .select("created_at, delta, staff_label")
        .eq("shop_id", session.shopId)
        .eq("member_id", member.id)
        .eq("kind", "stamp")
        .gte("created_at", sinceIso)
        .order("created_at", { ascending: false })
        .limit(40);

      const staffStamps = (recentEvents || []).filter(
        (ev) =>
          (ev.delta == null || Number(ev.delta) > 0) &&
          ev.staff_label !== "referral" &&
          ev.staff_label !== "birthday" &&
          ev.staff_label !== "system"
      );

      if (antiFraud.cooldownMinutes > 0 && staffStamps.length > 0) {
        const latestMs = new Date(staffStamps[0].created_at).getTime();
        const cooldownMs = antiFraud.cooldownMinutes * 60_000;
        const elapsed = Date.now() - latestMs;
        if (Number.isFinite(latestMs) && elapsed < cooldownMs) {
          const waitMins = Math.max(1, Math.ceil((cooldownMs - elapsed) / 60_000));
          return NextResponse.json(
            {
              error: `حماية ضد التكرار: العميل لسه واخد ختم — استنى ${waitMins} دقيقة`,
              code: "fraud_cooldown",
              wait_minutes: waitMins,
            },
            { status: 429 }
          );
        }
      }

      if (antiFraud.maxPerDay > 0) {
        const today = todayKey();
        const todayCount = staffStamps.filter(
          (ev) => dayKey(ev.created_at) === today
        ).length;
        if (todayCount >= antiFraud.maxPerDay) {
          return NextResponse.json(
            {
              error: `حماية ضد التكرار: العميل وصل للحد الأقصى (${antiFraud.maxPerDay}) النهارده`,
              code: "fraud_daily_limit",
            },
            { status: 429 }
          );
        }
      }
    }
  }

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

    const nextLifetime = prevLifetime + earned;
    await admin
      .from("members")
      .update({ lifetime_stamps: nextLifetime })
      .eq("id", member.id)
      .eq("shop_id", session.shopId);

    const prevVip = resolveVipTier(vipCfg, prevLifetime);
    const nextVip = resolveVipTier(vipCfg, nextLifetime);
    const vipUpgraded =
      nextVip &&
      prevVip &&
      nextVip.level !== prevVip.level &&
      nextVip.level !== "bronze"
        ? nextVip
        : null;

    const unlockedRewardLabel = detectUnlockedReward({
      prevCount: base,
      nextCount: next,
      target: pointsTarget,
      rewardLabel: shopRow.reward_label,
      rewardTiers: shopRow.reward_tiers,
    });
    // Start visit logging & wallet pushes immediately so they run in flight
    // while the response flushes; after() keeps Vercel alive until settled.
    const bgTasks: Promise<unknown>[] = [
      recordVisit({
        shopId: session.shopId,
        memberId: member.id,
        kind: "stamp",
        staffLabel,
      }).catch(() => {}),
      patchGoogleLoyaltyObject(
        {
          id: member.id,
          name: member.name,
          phone: member.phone,
          stamps: member.stamps,
          lifetime_stamps: nextLifetime,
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
      ).catch(() => {}),
    ];
    if (isAppleWalletEnabled()) {
      const appleMsg = unlockedRewardLabel
        ? rewardReadyWalletMessage({
            shopName: shopRow.name,
            rewardLabel: unlockedRewardLabel,
            lang: notifLang,
          })
        : vipUpgraded
          ? vipUpgradeMessage({
              shopName: shopRow.name,
              tierLabel: notifLang === "ar" ? vipUpgraded.labelAr : vipUpgraded.labelEn,
              perk: vipUpgraded.perk,
              lang: notifLang,
            })
          : toastLine(
              cardMessageState(next, pointsTarget),
              Math.max(0, pointsTarget - next),
              Date.now(),
              null,
              "points",
              notifLang
            );
      bgTasks.push(
        notifyAppleWalletMember(member.id, {
          shopId: shopRow.id,
          message: appleMsg,
        }).catch(() => {})
      );
    }
    after(() => Promise.allSettled(bgTasks));

    return NextResponse.json({
      points: next,
      points_target: pointsTarget,
      awarded: earned,
      reward_ready: next >= pointsTarget,
      applied: true,
      needs_confirm: false,
      reward_issued: false,
      happy_hour: happyHourOn,
      vip_tier: nextVip?.level ?? null,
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

  let nextVipTier: string | null = null;
  if (result.applied) {
    const shop = shopRow;
    let nextLifetime = prevLifetime + appliedCount;
    const { data: freshLife } = await admin
      .from("members")
      .select("lifetime_stamps")
      .eq("id", member.id)
      .maybeSingle();
    const dbLife = Math.round(Number(freshLife?.lifetime_stamps ?? 0) || 0);
    if (dbLife >= nextLifetime) {
      nextLifetime = dbLife;
    } else {
      await admin
        .from("members")
        .update({ lifetime_stamps: nextLifetime })
        .eq("id", member.id)
        .eq("shop_id", session.shopId);
    }
    const prevVip = resolveVipTier(vipCfg, prevLifetime);
    const nextVip = resolveVipTier(vipCfg, nextLifetime);
    nextVipTier = nextVip?.level ?? null;
    const vipUpgraded =
      nextVip &&
      prevVip &&
      nextVip.level !== prevVip.level &&
      nextVip.level !== "bronze"
        ? nextVip
        : null;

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
    const bgTasks: Promise<unknown>[] = [
      recordVisit({
        shopId: session.shopId,
        memberId: parsed.data.memberId,
        kind: "stamp",
        staffLabel,
      }).catch(() => {}),
      patchGoogleLoyaltyObject(
        {
          id: member.id,
          name: member.name,
          phone: member.phone,
          stamps: result.stamps,
          lifetime_stamps: nextLifetime,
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
      ).catch(() => {}),
    ];
    if (isAppleWalletEnabled()) {
      const appleMsg = unlockedRewardLabel
        ? rewardReadyWalletMessage({
            shopName: shop.name,
            rewardLabel: unlockedRewardLabel,
            lang: notifLang,
          })
        : vipUpgraded
          ? vipUpgradeMessage({
              shopName: shop.name,
              tierLabel: notifLang === "ar" ? vipUpgraded.labelAr : vipUpgraded.labelEn,
              perk: vipUpgraded.perk,
              lang: notifLang,
            })
          : toastLine(
              cardMessageState(result.stamps, result.reward_target),
              Math.max(0, result.reward_target - result.stamps),
              Date.now(),
              null,
              "stamps",
              notifLang
            );
      bgTasks.push(
        notifyAppleWalletMember(member.id, {
          shopId: shop.id,
          message: appleMsg,
        }).catch(() => {})
      );
    }
    after(() => Promise.allSettled(bgTasks));
  }

  return NextResponse.json({
    ...result,
    happy_hour: happyHourOn && appliedCount >= 2,
    awarded: appliedCount,
    vip_tier: nextVipTier,
  });
}
