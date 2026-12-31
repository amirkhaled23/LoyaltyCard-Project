import { randomInt } from "crypto";
import { NextResponse, after } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseMode, parsePointsTarget, resolveProgram } from "@/lib/loyalty";
import {
  parseNotificationLang,
  parseSpinWheel,
} from "@/lib/shop-extras";
import {
  detectUnlockedReward,
  patchGoogleLoyaltyObject,
} from "@/lib/google-wallet";
import {
  isAppleWalletEnabled,
  notifyAppleWalletMember,
} from "@/lib/apple-wallet";
import { rewardReadyWalletMessage } from "@/lib/card-messages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 6) {
    return NextResponse.json({ error: "Invalid token" }, { status: 400 });
  }

  const ip = getClientIp(request);
  const ipRl = checkRateLimit(`spin:${ip}`, 10, 60_000);
  if (!ipRl.allowed) {
    return NextResponse.json({ error: "حاول تاني بعد شوية" }, { status: 429 });
  }
  const tokRl = checkRateLimit(`spin-tok:${token}`, 5, 60_000);
  if (!tokRl.allowed) {
    return NextResponse.json({ error: "استنى لحظة وجرّب تاني" }, { status: 429 });
  }

  const admin = createAdminClient();
  const { data: member } = await admin
    .from("members")
    .select(
      "id, shop_id, name, phone, stamps, points, program, lifetime_stamps, card_token, shops(id, name, slug, brand_color, logo_url, reward_target, reward_label, reward_tiers, loyalty_mode, points_target, latitude, longitude, card_messages)"
    )
    .eq("card_token", token)
    .maybeSingle();

  if (!member) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  const shopRaw = Array.isArray(member.shops) ? member.shops[0] : member.shops;
  const shop = shopRaw as {
    id: string;
    name: string;
    slug: string;
    brand_color: string | null;
    logo_url: string | null;
    reward_target: number;
    reward_label: string;
    reward_tiers: unknown;
    loyalty_mode: string | null;
    points_target: number | null;
    latitude: number | null;
    longitude: number | null;
    card_messages: unknown;
  } | null;

  if (!shop?.id) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  const mode = parseMode(shop.loyalty_mode);
  const program = resolveProgram(mode, member.program);
  const rewardTarget = Math.max(1, Number(shop.reward_target ?? 8) || 8);
  const pointsTarget = parsePointsTarget(shop.points_target);
  const spinWheel = parseSpinWheel(shop.card_messages, program);
  const notifLang = parseNotificationLang(shop.card_messages);

  if (!spinWheel.enabled || spinWheel.slices.length < 2) {
    return NextResponse.json(
      { error: "عجلة الحظ غير مفعّلة حاليًا" },
      { status: 400 }
    );
  }

  const idempotencyKey = `spin:${member.id}`;
  const { data: already } = await admin
    .from("stamp_events")
    .select("id")
    .eq("member_id", member.id)
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();

  if (already) {
    return NextResponse.json(
      { error: "لفيت العجلة قبل كده", alreadySpun: true },
      { status: 409 }
    );
  }

  const sliceIndex = randomInt(spinWheel.slices.length);
  const slice = spinWheel.slices[sliceIndex];
  const currentStamps = Math.max(0, Math.round(Number(member.stamps ?? 0) || 0));
  const currentPoints = Math.max(0, Number(member.points ?? 0) || 0);
  const currentLifetime = Math.max(0, Math.round(Number(member.lifetime_stamps ?? 0) || 0));

  let appliedDelta = 0;
  if (slice.type === "bonus" && slice.amount > 0) {
    if (program === "points") {
      appliedDelta = Math.max(0, Math.round(slice.amount));
    } else {
      appliedDelta = Math.max(0, Math.min(Math.round(slice.amount), rewardTarget - currentStamps));
    }
  }

  const staffLabel = `spin:${slice.type}:${slice.label}`.slice(0, 60);
  const { error: evErr } = await admin.from("stamp_events").insert({
    shop_id: shop.id,
    member_id: member.id,
    kind: "stamp",
    delta: appliedDelta,
    idempotency_key: idempotencyKey,
    staff_label: staffLabel,
  });

  if (evErr) {
    if (evErr.code === "23505") {
      return NextResponse.json(
        { error: "لفيت العجلة قبل كده", alreadySpun: true },
        { status: 409 }
      );
    }
    console.error("[Spin] Failed to insert spin event:", evErr);
    return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
  }

  const nextStamps = program === "stamps" ? currentStamps + appliedDelta : currentStamps;
  const nextPoints = program === "points" ? currentPoints + appliedDelta : currentPoints;
  const nextLifetime = currentLifetime + appliedDelta;

  if (appliedDelta > 0) {
    const updatePayload: Record<string, number> = {
      lifetime_stamps: nextLifetime,
    };
    if (program === "points") {
      updatePayload.points = nextPoints;
    } else {
      updatePayload.stamps = nextStamps;
    }
    await admin
      .from("members")
      .update(updatePayload)
      .eq("id", member.id)
      .eq("shop_id", shop.id);

    const prevCount = program === "points" ? currentPoints : currentStamps;
    const nextCount = program === "points" ? nextPoints : nextStamps;
    const target = program === "points" ? pointsTarget : rewardTarget;
    const unlockedRewardLabel = detectUnlockedReward({
      prevCount,
      nextCount,
      target,
      rewardLabel: shop.reward_label,
      rewardTiers: shop.reward_tiers,
    });

    after(() =>
      patchGoogleLoyaltyObject(
        {
          id: member.id,
          name: member.name || "",
          phone: member.phone,
          stamps: nextStamps,
          points: nextPoints,
          program,
          card_token: member.card_token,
        },
        {
          id: shop.id,
          name: shop.name,
          slug: shop.slug,
          brand_color: shop.brand_color,
          logo_url: shop.logo_url,
          reward_target: rewardTarget,
          reward_label: shop.reward_label,
          reward_tiers: shop.reward_tiers,
          loyalty_mode: mode,
          points_target: pointsTarget,
          latitude: shop.latitude,
          longitude: shop.longitude,
          card_messages: shop.card_messages,
        },
        { unlockedRewardLabel, notify: "stamp" }
      ).catch(() => {})
    );

    if (isAppleWalletEnabled()) {
      const appleMsg = unlockedRewardLabel
        ? rewardReadyWalletMessage({
            shopName: shop.name,
            rewardLabel: unlockedRewardLabel,
            lang: notifLang,
          })
        : notifLang === "ar"
          ? `مبروك! كسبت ${slice.label} من عجلة الحظ في ${shop.name} 🎡🎉`
          : `Congrats! You won ${slice.label} on ${shop.name}'s lucky wheel 🎡🎉`;
      after(() =>
        notifyAppleWalletMember(member.id, {
          shopId: shop.id,
          message: appleMsg,
        }).catch(() => {})
      );
    }
  }

  return NextResponse.json({
    ok: true,
    sliceIndex,
    slice,
    appliedDelta,
    stamps: nextStamps,
    points: nextPoints,
  });
}
