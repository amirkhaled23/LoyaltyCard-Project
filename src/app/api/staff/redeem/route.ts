import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { patchLoyaltyObjectInBackground } from "@/lib/wallet";
import {
  isGoogleWalletEnabled,
  patchGoogleLoyaltyObject,
} from "@/lib/google-wallet";
import {
  isAppleWalletEnabled,
  notifyAppleWalletMember,
} from "@/lib/apple-wallet";
import { toastLine } from "@/lib/card-messages";
import { syncPass } from "@/lib/passlet";
import { recordVisit } from "@/lib/visits";
import { resolveProgram, parseProgram, parsePointsTarget } from "@/lib/loyalty";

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
      "id, shop_id, name, phone, stamps, program, points, card_token, created_at, passlet_pass_id, passlet_revision, shops!inner(id, name, slug, brand_color, logo_url, reward_target, reward_label, reward_tiers, loyalty_mode, points_target, latitude, longitude, card_messages)"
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
  const staffLabel = session.staffName?.trim() || "staff";
  const redeemExtras = member as { program?: unknown; points?: unknown };
  const redeemMode = shopRow as {
    loyalty_mode?: unknown;
    points_target?: unknown;
    latitude?: number | string | null;
    longitude?: number | string | null;
    card_messages?: unknown;
  };

  if (resolveProgram(redeemMode?.loyalty_mode, redeemExtras?.program) === "points") {
    const pointsTarget = parsePointsTarget(redeemMode?.points_target);
    const current = Math.max(0, Number(redeemExtras?.points ?? 0) || 0);

    if (current < pointsTarget) {
      return NextResponse.json(
        { error: "المكافأة مش جاهزة على الكارت ده", applied: false },
        { status: 400 }
      );
    }

    // The reward at the target ends the cycle: it is handed over and the card
    // starts again from zero. That reset is also what re-arms the gifts along
    // the way, so the member begins the next run with every rung open.
    const next = 0;
    const { error: pointsError } = await admin
      .from("members")
      .update({ points: next, last_visit_at: new Date().toISOString() })
      .eq("id", member.id)
      .eq("shop_id", session.shopId);

    if (pointsError) {
      console.error("[points] redeem failed:", pointsError.message);
      return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
    }

    after(() =>
      recordVisit({
        shopId: session.shopId,
        memberId: member.id,
        kind: "redeem",
        staffLabel,
      }).catch(() => {})
    );

    // The event log is what the card reads to know the cycle restarted, and it
    // is also where the member's own history comes from; a points redemption
    // belongs in it exactly like a stamp one.
    await admin.from("stamp_events").insert({
      shop_id: session.shopId,
      member_id: member.id,
      kind: "redeem",
      delta: -pointsTarget,
      idempotency_key: `points-redeem:${parsed.data.idempotencyKey}`,
      staff_label: staffLabel,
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
          reward_target: shopRow.reward_target,
          reward_label: shopRow.reward_label,
          reward_tiers: shopRow.reward_tiers,
          loyalty_mode: "points",
          points_target: pointsTarget,
          latitude: redeemMode.latitude ?? null,
          longitude: redeemMode.longitude ?? null,
          card_messages: redeemMode.card_messages,
        },
        { notify: "redeem" }
      ).catch(() => {})
    );

    // Native Apple Wallet push (points redeem).
    if (isAppleWalletEnabled()) {
      const appleMsg = toastLine("used", 0, Date.now(), null, "points", "ar");
      after(() =>
        notifyAppleWalletMember(member.id, {
          shopId: shopRow.id,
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
              reward_target: shopRow.reward_target,
              reward_label: shopRow.reward_label,
              mode: "points",
              points_target: pointsTarget,
            },
            { notify: "redeem" }
          );
        } catch (err) {
          console.error("[Passlet] Points redeem sync failed:", err);
        }
      });
    }

    return NextResponse.json({
      stamps: 0,
      points: next,
      points_target: pointsTarget,
      applied: true,
      reward_target: shopRow.reward_target,
    });
  }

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
    after(() =>
      recordVisit({
        shopId: session.shopId,
        memberId: parsed.data.memberId,
        kind: "redeem",
        staffLabel,
      }).catch(() => {})
    );

    void patchLoyaltyObjectInBackground({
      memberId: parsed.data.memberId,
      stamps: result.stamps,
      rewardTarget: shop?.reward_target || 8,
      rewardLabel: shop?.reward_label || "قهوة مجانية",
    });

    after(() =>
      patchGoogleLoyaltyObject(
        {
          id: member.id,
          name: member.name,
          phone: member.phone,
          stamps: result.stamps,
          points: Math.max(0, Number(redeemExtras?.points ?? 0) || 0),
          program: "stamps",
          card_token: member.card_token,
        },
        {
          id: shop.id,
          name: shop.name,
          slug: shop.slug,
          brand_color: shop.brand_color,
          logo_url: shop.logo_url,
          reward_target: shop?.reward_target || 8,
          reward_label: shop?.reward_label || "قهوة مجانية",
          reward_tiers: shop?.reward_tiers,
          loyalty_mode: String(redeemMode?.loyalty_mode ?? "stamps"),
          latitude: redeemMode.latitude ?? null,
          longitude: redeemMode.longitude ?? null,
          card_messages: redeemMode.card_messages,
        },
        { notify: "redeem" }
      ).catch(() => {})
    );

    // Native Apple Wallet push (stamp redeem).
    if (isAppleWalletEnabled()) {
      const appleMsg = toastLine("used", 0, Date.now(), null, "stamps", "ar");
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
              reward_target: shop?.reward_target || 8,
              reward_label: shop?.reward_label || "قهوة مجانية",
            },
            // Taking the reward is one of the few moments worth a wallet line.
            { notify: "redeem" }
          );
        } catch (err) {
          console.error("[Passlet] Redeem sync failed:", err);
        }
      });
    }
  }

  return NextResponse.json({
    stamps: result.stamps,
    applied: result.applied,
    reward_target: shop?.reward_target || 8,
  });
}
