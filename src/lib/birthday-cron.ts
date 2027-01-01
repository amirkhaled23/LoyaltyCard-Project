import { createAdminClient } from "@/lib/supabase/server";
import { appendCardLink, deliverWalletMessage } from "@/lib/wallet-notify";
import { isGoogleWalletEnabled, patchGoogleLoyaltyObject } from "@/lib/google-wallet";
import { isAppleWalletVerified } from "@/lib/apple-wallet";
import { birthdayDefaultMessage, stampsAr } from "@/lib/card-messages";
import { parseMode, parsePointsTarget, resolveProgram } from "@/lib/loyalty";
import {
  mergeCardMessages,
  parseBirthdayConfig,
  parseBusinessCategory,
  parseNotificationLang,
} from "@/lib/shop-extras";

const CAIRO_TZ = "Africa/Cairo";
const WORKERS = 6;

const cairoPartsFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: CAIRO_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayCairoDateParts(now: Date = new Date()): {
  year: number;
  mmdd: string;
} {
  const iso = cairoPartsFmt.format(now); // YYYY-MM-DD
  const [y, m, d] = iso.split("-");
  return {
    year: Number(y) || now.getUTCFullYear(),
    mmdd: `${m || "01"}-${d || "01"}`,
  };
}

function isMissingColumnError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === "42703" ||
    err.code === "PGRST204" ||
    /column .*(does not exist|schema cache)/i.test(err.message || "")
  );
}

export function renderBirthdayTemplate(
  template: string,
  vars: { name: string; shop: string; bonus: string }
): string {
  return template
    .replace(/\{name\}/g, vars.name)
    .replace(/\{shop\}/g, vars.shop)
    .replace(/\{bonus\}/g, vars.bonus)
    .trim();
}

interface ShopBirthdayRow {
  id: string;
  name: string | null;
  slug: string | null;
  brand_color: string | null;
  logo_url: string | null;
  reward_target: number | null;
  reward_label: string | null;
  reward_tiers: unknown;
  loyalty_mode: string | null;
  points_target: number | null;
  latitude: number | string | null;
  longitude: number | string | null;
  card_messages: unknown;
}

interface MemberBirthdayRow {
  id: string;
  name: string | null;
  phone: string | null;
  stamps: number | null;
  points: number | null;
  program: string | null;
  card_token: string | null;
  birthday_mmdd: string | null;
  birthday_sent_year: number | null;
}

async function processOneBirthday(
  admin: ReturnType<typeof createAdminClient>,
  shop: ShopBirthdayRow,
  member: MemberBirthdayRow,
  currentYear: number
): Promise<{ sent: boolean; failed: boolean; unreachable: boolean }> {
  const mode = parseMode(shop.loyalty_mode);
  const defaultUnit = mode === "points" ? "points" : "stamps";
  const cfg = parseBirthdayConfig(shop.card_messages, defaultUnit);
  const notifLang = parseNotificationLang(shop.card_messages);
  const category = parseBusinessCategory(shop.card_messages);
  const rewardTarget = Math.max(1, Number(shop.reward_target ?? 8) || 8);
  const pointsTarget = parsePointsTarget(shop.points_target);

  const program = resolveProgram(mode, member.program);
  let bonusText = "";
  let nextStamps = Math.max(0, Math.round(Number(member.stamps) || 0));
  let nextPoints = Math.max(0, Number(member.points) || 0);
  let awarded = false;

  if (cfg.bonus > 0) {
    if (program === "points") {
      const key = `bday:${member.id}:${currentYear}:points`;
      const { error: evErr } = await admin.from("stamp_events").insert({
        shop_id: shop.id,
        member_id: member.id,
        kind: "stamp",
        delta: cfg.bonus,
        idempotency_key: key,
        staff_label: "birthday",
      });
      if (!evErr) {
        nextPoints += cfg.bonus;
        await admin
          .from("members")
          .update({ points: nextPoints })
          .eq("id", member.id)
          .eq("shop_id", shop.id);
        awarded = true;
        bonusText =
          notifLang === "ar"
            ? `ضفنالك ${cfg.bonus} نقطة هدية`
            : `we added ${cfg.bonus} bonus points`;
      }
    } else {
      const space = Math.max(0, rewardTarget - nextStamps);
      const toGive = Math.min(cfg.bonus, space);
      let added = 0;
      for (let i = 0; i < toGive; i += 1) {
        const { data: rpcRes } = await admin.rpc("apply_stamp", {
          p_member_id: member.id,
          p_key: `bday:${member.id}:${currentYear}:${i}:confirm`,
          p_staff: "birthday",
        });
        const row = Array.isArray(rpcRes) ? rpcRes[0] : null;
        if (row?.applied) {
          nextStamps = Number(row.stamps ?? nextStamps + 1);
          added += 1;
        }
      }
      if (added > 0) {
        awarded = true;
        bonusText =
          notifLang === "ar"
            ? `ضفنالك ${stampsAr(added)} هدية`
            : `we added ${added} bonus ${added === 1 ? "stamp" : "stamps"}`;
      }
    }
  }

  const baseMessage = cfg.message
    ? renderBirthdayTemplate(cfg.message, {
        name: member.name || "",
        shop: shop.name || "",
        bonus: bonusText,
      })
    : birthdayDefaultMessage({
        name: member.name,
        shopName: shop.name || "",
        bonusText,
        lang: notifLang,
        category,
      });
  const message = appendCardLink(baseMessage, member.card_token);

  if (awarded && isGoogleWalletEnabled()) {
    await patchGoogleLoyaltyObject(
      {
        id: member.id,
        name: member.name || "",
        phone: member.phone,
        stamps: nextStamps,
        points: nextPoints,
        program,
        card_token: member.card_token || "",
      },
      {
        id: shop.id,
        name: shop.name || "",
        slug: shop.slug || "",
        brand_color: shop.brand_color,
        logo_url: shop.logo_url,
        reward_target: rewardTarget,
        reward_label: shop.reward_label || "",
        reward_tiers: shop.reward_tiers,
        loyalty_mode: mode,
        points_target: pointsTarget,
        latitude: shop.latitude,
        longitude: shop.longitude,
        card_messages: shop.card_messages,
      }
    ).catch(() => {});
  }

  const walletsReady = isGoogleWalletEnabled() || isAppleWalletVerified();
  const result = walletsReady
    ? await deliverWalletMessage({
        memberId: member.id,
        shopId: shop.id,
        shopName: shop.name || "",
        message,
        idempotencyKey: `bday-msg-${member.id}-${currentYear}`,
      })
    : { ok: false, error: "wallet_not_configured" };

  if (result.ok || awarded) {
    await admin
      .from("members")
      .update({ birthday_sent_year: currentYear })
      .eq("id", member.id)
      .eq("shop_id", shop.id);
    return {
      sent: result.ok,
      failed: !result.ok,
      unreachable: !result.ok && (result.error === "no_pass" || result.error === "google_daily_cap"),
    };
  }

  return {
    sent: false,
    failed: true,
    unreachable: result.error === "no_pass" || result.error === "google_daily_cap",
  };
}

/**
 * Catches a brand-new member whose birthday is today and who joined after
 * the daily cron run. Safe and idempotent (guarded by `birthday_sent_year`
 * and stamp_events idempotency keys).
 */
export async function processMemberBirthdayIfToday(
  shopId: string,
  memberId: string
): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { year: currentYear, mmdd: todayMmDd } = todayCairoDateParts();

    const { data: shop } = await admin
      .from("shops")
      .select(
        "id, name, slug, brand_color, logo_url, reward_target, reward_label, reward_tiers, loyalty_mode, points_target, latitude, longitude, card_messages"
      )
      .eq("id", shopId)
      .maybeSingle();
    if (!shop) return false;

    const mode = parseMode(shop.loyalty_mode) === "points" ? "points" : "stamps";
    if (!parseBirthdayConfig(shop.card_messages, mode).enabled) return false;

    const { data: member, error: memErr } = await admin
      .from("members")
      .select(
        "id, name, phone, stamps, points, program, card_token, birthday_mmdd, birthday_sent_year"
      )
      .eq("id", memberId)
      .eq("shop_id", shopId)
      .maybeSingle();
    if (memErr || !member) return false;
    if (member.birthday_mmdd !== todayMmDd) return false;
    if (Number(member.birthday_sent_year ?? 0) === currentYear) return false;

    const outcome = await processOneBirthday(
      admin,
      shop as ShopBirthdayRow,
      member as MemberBirthdayRow,
      currentYear
    );
    return outcome.sent;
  } catch {
    return false;
  }
}

export async function runBirthdayCron(budgetMs = 20_000): Promise<{
  ok: boolean;
  sent: number;
  failed: number;
  unreachable: number;
  shops: number;
  migrationPending?: boolean;
}> {
  const admin = createAdminClient();
  const started = Date.now();
  const runIso = new Date(started).toISOString();
  const { year: currentYear, mmdd: todayMmDd } = todayCairoDateParts();

  const { data: shops, error: shopErr } = await admin
    .from("shops")
    .select(
      "id, name, slug, brand_color, logo_url, reward_target, reward_label, reward_tiers, loyalty_mode, points_target, latitude, longitude, card_messages"
    );

  if (shopErr || !shops) {
    return { ok: true, sent: 0, failed: 0, unreachable: 0, shops: 0 };
  }

  const enabledShops = shops.filter((shop) => {
    const mode = parseMode(shop.loyalty_mode) === "points" ? "points" : "stamps";
    return parseBirthdayConfig(shop.card_messages, mode).enabled;
  });

  if (enabledShops.length === 0) {
    return { ok: true, sent: 0, failed: 0, unreachable: 0, shops: 0 };
  }

  let sent = 0;
  let failed = 0;
  let unreachable = 0;
  let migrationPending = false;

  for (const shop of enabledShops) {
    if (Date.now() - started > budgetMs) break;

    const { data: members, error: memErr } = await admin
      .from("members")
      .select(
        "id, name, phone, stamps, points, program, card_token, birthday_mmdd, birthday_sent_year"
      )
      .eq("shop_id", shop.id)
      .eq("birthday_mmdd", todayMmDd)
      .limit(100);

    if (memErr) {
      if (isMissingColumnError(memErr)) {
        migrationPending = true;
        break;
      }
      continue;
    }

    const due = (members || []).filter(
      (m) => Number(m.birthday_sent_year ?? 0) !== currentYear
    );

    let shopSent = 0;
    let shopFailed = 0;
    let shopUnreachable = 0;

    if (due.length > 0) {
      let cursor = 0;
      const workers = Array.from(
        { length: Math.min(WORKERS, due.length) },
        async () => {
          for (;;) {
            const idx = cursor++;
            if (idx >= due.length) return;
            if (Date.now() - started > budgetMs) return;

            const outcome = await processOneBirthday(
              admin,
              shop as ShopBirthdayRow,
              due[idx] as MemberBirthdayRow,
              currentYear
            );
            if (outcome.sent) {
              sent += 1;
              shopSent += 1;
            }
            if (outcome.failed) {
              failed += 1;
              shopFailed += 1;
            }
            if (outcome.unreachable) {
              unreachable += 1;
              shopUnreachable += 1;
            }
          }
        }
      );
      await Promise.all(workers);
    }

    try {
      const { data: fresh } = await admin
        .from("shops")
        .select("card_messages")
        .eq("id", shop.id)
        .maybeSingle();
      await admin
        .from("shops")
        .update({
          card_messages: mergeCardMessages(fresh?.card_messages ?? shop.card_messages, {
            automationRuns: {
              birthday: {
                lastRunAt: runIso,
                sent: shopSent,
                failed: shopFailed,
                unreachable: shopUnreachable,
              },
            },
          }),
        })
        .eq("id", shop.id);
    } catch {
      // Non-fatal metadata update.
    }
  }

  return {
    ok: true,
    sent,
    failed,
    unreachable,
    shops: enabledShops.length,
    ...(migrationPending ? { migrationPending: true } : {}),
  };
}
