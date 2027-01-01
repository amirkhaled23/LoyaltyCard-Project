import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/phone";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createSaveWalletUrl } from "@/lib/wallet";
import { isWalletConfigured } from "@/lib/env";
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
} from "@/lib/card-messages";
import { getShopSubscription } from "@/lib/billing";
import { recordVisit } from "@/lib/visits";
import {
  parseMode,
  parsePointsTarget,
  parseProgram,
  resolveProgram,
  type Program,
} from "@/lib/loyalty";
import { parseNotificationLang, parseShopGrowth } from "@/lib/shop-extras";
import { processMemberBirthdayIfToday, todayCairoDateParts } from "@/lib/birthday-cron";

/** One named cookie out of a Cookie header, or null. */
function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

const joinSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{3,40}$/),
  name: z.string().trim().min(1, "اكتب اسمك").max(80),
  phone: z.string().trim().min(8, "رقم الموبايل مش مظبوط").max(30),
  /** Only read when the shop offers both cards and the member picks one. */
  program: z.enum(["stamps", "points"]).optional(),
  /** Optional referral token (?ref=<card_token>) from an existing member. */
  ref: z.string().trim().max(64).optional(),
  /** Optional birthday month-day ("MM-DD") for automatic birthday rewards. */
  birthday_mmdd: z
    .string()
    .trim()
    .regex(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/)
    .optional()
    .or(z.literal("")),
});

/** The card an existing member already holds. Missing column means stamps. */
async function readProgram(
  admin: ReturnType<typeof createAdminClient>,
  memberId: string
): Promise<Program> {
  const { data } = await admin
    .from("members")
    .select("program")
    .eq("id", memberId)
    .maybeSingle();
  return parseProgram(data?.program);
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`join:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "حاول تاني بعد شوية" },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const parsed = joinSchema.safeParse(body);
  if (!parsed.success) {
    const issues = parsed.error.issues;
    if (issues.some((i) => i.path[0] === "phone")) {
      return NextResponse.json(
        {
          error: "رقم الموبايل مش مظبوط — لازم يكون ١٠ أرقام على الأقل",
          field: "phone",
          code: "invalid_phone",
        },
        { status: 400 }
      );
    }
    if (issues.some((i) => i.path[0] === "name")) {
      return NextResponse.json(
        { error: "اكتب اسمك", field: "name", code: "invalid_name" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "بيانات غير صالحة", code: "bad_request" },
      { status: 400 }
    );
  }

  const normalizedPhone = normalizePhone(parsed.data.phone);
  if (!normalizedPhone) {
    return NextResponse.json(
      {
        error: "رقم الموبايل مش مظبوط — لازم يكون ١٠ أرقام على الأقل",
        field: "phone",
        code: "invalid_phone",
      },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: shop, error: shopError } = await admin
    .from("shops")
    .select(
      "id, slug, name, brand_color, logo_url, reward_target, reward_label, plan_id, subscription_status, trial_ends_at, paid_until, created_at"
    )
    .eq("slug", parsed.data.slug)
    .single();

  if (shopError || !shop) {
    return NextResponse.json({ error: "المحل ده مش موجود" }, { status: 404 });
  }

  // The shop decides what it offers; when it offers both, the member picks.
  // Its own query: a database without the points migration is a stamp shop.
  const { data: modeRow } = await admin
    .from("shops")
    .select("loyalty_mode")
    .eq("id", shop.id)
    .maybeSingle();
  const mode = parseMode(modeRow?.loyalty_mode);
  const program: Program =
    mode === "both" ? parseProgram(parsed.data.program) : mode;

  // Is this number already a member here?
  const { data: existingMember } = await admin
    .from("members")
    .select("id, card_token")
    .eq("shop_id", shop.id)
    .eq("phone", normalizedPhone)
    .maybeSingle();

  // The owner's call: a returning member who types their name and number gets
  // their card page, first time or tenth time. The page they land on shows only
  // what a card needs - the count, the reward, the QR and the two wallet
  // buttons - so the exposure is the card itself and nothing else.
  if (existingMember) {
    return NextResponse.json({
      existing: true,
      already_member: false,
      cardPath: existingMember.card_token ? `/c/${existingMember.card_token}` : null,
      program: await readProgram(admin, existingMember.id),
      shop_name: shop.name,
    });
  }

  const subscription = getShopSubscription(shop);
  if (subscription.isExpired) {
    return NextResponse.json(
      {
        error:
          "الاشتراك انتهى — التسجيل الجديد متوقف مؤقتًا، كلّم صاحب المحل",
      },
      { status: 403 }
    );
  }

  const { data: created, error: createError } = await admin
    .from("members")
    .insert({
      shop_id: shop.id,
      name: parsed.data.name,
      phone: normalizedPhone,
    })
    .select("id, name, stamps, card_token, created_at")
    .single();

  if (createError || !created) {
    return NextResponse.json(
      { error: "حصلت مشكلة، جرّب تاني" },
      { status: 500 }
    );
  }

  // The card type is written after the insert so a member row that predates
  // the points migration can still be created.
  if (program === "points") {
    const { error: programError } = await admin
      .from("members")
      .update({ program: "points" })
      .eq("id", created.id);
    if (programError) {
      console.error("[points] program write failed:", programError.message);
    }
  }

  // Optional birthday (MM-DD only); fail open if the column is not migrated yet.
  if (parsed.data.birthday_mmdd) {
    try {
      await admin
        .from("members")
        .update({ birthday_mmdd: parsed.data.birthday_mmdd })
        .eq("id", created.id);
      if (parsed.data.birthday_mmdd === todayCairoDateParts().mmdd) {
        after(() =>
          processMemberBirthdayIfToday(shop.id, created.id).catch(() => {})
        );
      }
    } catch {
      // Migration pending — keep join working cleanly.
    }
  }

  await recordVisit({ shopId: shop.id, memberId: created.id, kind: "join" });

  // Award WhatsApp referral bonus when a brand-new member joins via a valid
  // friend link from the same shop. Strictly honors stamps cap & points uncapped.
  const refToken = parsed.data.ref?.trim() || "";
  if (refToken && /^[A-Za-z0-9_-]{6,64}$/.test(refToken)) {
    try {
      const { data: shopExtras } = await admin
        .from("shops")
        .select("card_messages, reward_tiers, points_target, latitude, longitude")
        .eq("id", shop.id)
        .maybeSingle();
      const growth = parseShopGrowth(
        shopExtras?.card_messages,
        mode === "points" ? "points" : "stamps"
      );
      const notifLang = parseNotificationLang(shopExtras?.card_messages);
      if (growth.referralEnabled && growth.referralBonus > 0) {
        const { data: referrer } = await admin
          .from("members")
          .select("id, name, phone, stamps, points, program, card_token, created_at")
          .eq("shop_id", shop.id)
          .eq("card_token", refToken)
          .maybeSingle();
        if (referrer && referrer.id !== created.id) {
          const { count: priorRefs } = await admin
            .from("stamp_events")
            .select("id", { count: "exact", head: true })
            .eq("shop_id", shop.id)
            .eq("member_id", referrer.id)
            .eq("staff_label", "referral");
          if ((priorRefs ?? 0) < 20) {
            const refProgram = resolveProgram(mode, referrer.program);
            const pointsTarget = parsePointsTarget(shopExtras?.points_target);
            if (refProgram === "points") {
              const prevPts = Math.max(0, Number(referrer.points ?? 0) || 0);
              const bonus = Math.min(500, Math.max(1, growth.referralBonus));
              const refKey = `ref:${referrer.id}:${created.id}`;
              const { error: evErr } = await admin.from("stamp_events").insert({
                shop_id: shop.id,
                member_id: referrer.id,
                kind: "stamp",
                delta: bonus,
                idempotency_key: refKey,
                staff_label: "referral",
              });
              if (!evErr) {
                const nextPts = prevPts + bonus;
                await admin
                  .from("members")
                  .update({ points: nextPts })
                  .eq("id", referrer.id)
                  .eq("shop_id", shop.id);
                const unlockedRewardLabel = detectUnlockedReward({
                  prevCount: prevPts,
                  nextCount: nextPts,
                  target: pointsTarget,
                  rewardLabel: shop.reward_label,
                  rewardTiers: shopExtras?.reward_tiers,
                });
                after(() =>
                  patchGoogleLoyaltyObject(
                    {
                      id: referrer.id,
                      name: referrer.name,
                      phone: referrer.phone,
                      stamps: referrer.stamps,
                      points: nextPts,
                      program: "points",
                      card_token: referrer.card_token,
                    },
                    {
                      id: shop.id,
                      name: shop.name,
                      slug: shop.slug,
                      brand_color: shop.brand_color,
                      logo_url: shop.logo_url,
                      reward_target: shop.reward_target,
                      reward_label: shop.reward_label,
                      reward_tiers: shopExtras?.reward_tiers,
                      loyalty_mode: mode,
                      points_target: pointsTarget,
                      latitude: shopExtras?.latitude ?? null,
                      longitude: shopExtras?.longitude ?? null,
                      card_messages: shopExtras?.card_messages,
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
                    : toastLine(
                        cardMessageState(nextPts, pointsTarget),
                        Math.max(0, pointsTarget - nextPts),
                        Date.now(),
                        null,
                        "points",
                        notifLang
                      );
                  after(() =>
                    notifyAppleWalletMember(referrer.id, {
                      shopId: shop.id,
                      message: appleMsg,
                    }).catch(() => {})
                  );
                }
              }
            } else {
              const prevStamps = Math.max(0, Math.round(Number(referrer.stamps) || 0));
              const space = Math.max(0, shop.reward_target - prevStamps);
              const award = Math.min(growth.referralBonus, space);
              let latestStamps = prevStamps;
              for (let i = 0; i < award; i += 1) {
                const { data: rpcRes } = await admin.rpc("apply_stamp", {
                  p_member_id: referrer.id,
                  p_key: `ref:${referrer.id}:${created.id}:${i}:confirm`,
                  p_staff: "referral",
                });
                const row = Array.isArray(rpcRes) ? rpcRes[0] : null;
                if (row?.applied) {
                  latestStamps = Number(row.stamps ?? latestStamps + 1);
                }
              }
              if (latestStamps > prevStamps) {
                const unlockedRewardLabel = detectUnlockedReward({
                  prevCount: prevStamps,
                  nextCount: latestStamps,
                  target: shop.reward_target,
                  rewardLabel: shop.reward_label,
                  rewardTiers: shopExtras?.reward_tiers,
                });
                after(() =>
                  patchGoogleLoyaltyObject(
                    {
                      id: referrer.id,
                      name: referrer.name,
                      phone: referrer.phone,
                      stamps: latestStamps,
                      points: Math.max(0, Number(referrer.points ?? 0) || 0),
                      program: "stamps",
                      card_token: referrer.card_token,
                    },
                    {
                      id: shop.id,
                      name: shop.name,
                      slug: shop.slug,
                      brand_color: shop.brand_color,
                      logo_url: shop.logo_url,
                      reward_target: shop.reward_target,
                      reward_label: shop.reward_label,
                      reward_tiers: shopExtras?.reward_tiers,
                      loyalty_mode: mode,
                      points_target: pointsTarget,
                      latitude: shopExtras?.latitude ?? null,
                      longitude: shopExtras?.longitude ?? null,
                      card_messages: shopExtras?.card_messages,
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
                    : toastLine(
                        cardMessageState(latestStamps, shop.reward_target),
                        Math.max(0, shop.reward_target - latestStamps),
                        Date.now(),
                        null,
                        "stamps",
                        notifLang
                      );
                  after(() =>
                    notifyAppleWalletMember(referrer.id, {
                      shopId: shop.id,
                      message: appleMsg,
                    }).catch(() => {})
                  );
                }
              }
            }
          }
        }
      }
    } catch (refErr) {
      console.error("[Referral] Award failed:", refErr);
    }
  }

  // Native Apple Wallet (.pkpass) and Google Wallet passes are generated on
  // demand from the member's live row when the customer taps Add to Wallet.

  let saveUrl: string | null = null;
  if (program !== "points" && isWalletConfigured()) {
    try {
      saveUrl = await createSaveWalletUrl({
        memberId: created.id,
        memberName: created.name,
        stamps: created.stamps,
        rewardTarget: shop.reward_target,
        rewardLabel: shop.reward_label,
        cardToken: created.card_token,
        shopSlug: shop.slug,
        brandColor: shop.brand_color,
      });
    } catch (err) {
      console.error("[Stamp] Failed to create saveUrl:", err);
    }
  }

  return NextResponse.json({
    cardPath: `/c/${created.card_token}`,
    saveUrl,
    existing: false,
    program,
  });
}
