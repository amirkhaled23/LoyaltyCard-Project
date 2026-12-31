import { createAdminClient } from "@/lib/supabase/server";
import { deliverWalletMessage } from "@/lib/wallet-notify";
import { patchGoogleLoyaltyObject } from "@/lib/google-wallet";
import { birthdayDefaultMessage, stampsAr } from "@/lib/card-messages";
import { parseMode, parsePointsTarget, resolveProgram } from "@/lib/loyalty";
import {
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

function renderBirthdayTemplate(
  template: string,
  vars: { name: string; shop: string; bonus: string }
): string {
  return template
    .replace(/\{name\}/g, vars.name)
    .replace(/\{shop\}/g, vars.shop)
    .replace(/\{bonus\}/g, vars.bonus)
    .trim();
}

export async function runBirthdayCron(budgetMs = 20_000): Promise<{
  ok: boolean;
  sent: number;
  failed: number;
  shops: number;
  migrationPending?: boolean;
}> {
  const admin = createAdminClient();
  const started = Date.now();
  const { year: currentYear, mmdd: todayMmDd } = todayCairoDateParts();

  const { data: shops, error: shopErr } = await admin
    .from("shops")
    .select(
      "id, name, slug, brand_color, logo_url, reward_target, reward_label, reward_tiers, loyalty_mode, points_target, latitude, longitude, card_messages"
    );

  if (shopErr || !shops) {
    return { ok: true, sent: 0, failed: 0, shops: 0 };
  }

  const enabledShops = shops.filter((shop) => {
    const mode = parseMode(shop.loyalty_mode) === "points" ? "points" : "stamps";
    return parseBirthdayConfig(shop.card_messages, mode).enabled;
  });

  if (enabledShops.length === 0) {
    return { ok: true, sent: 0, failed: 0, shops: 0 };
  }

  let sent = 0;
  let failed = 0;
  let migrationPending = false;

  for (const shop of enabledShops) {
    if (Date.now() - started > budgetMs) break;
    const mode = parseMode(shop.loyalty_mode);
    const defaultUnit = mode === "points" ? "points" : "stamps";
    const cfg = parseBirthdayConfig(shop.card_messages, defaultUnit);
    const notifLang = parseNotificationLang(shop.card_messages);
    const category = parseBusinessCategory(shop.card_messages);
    const rewardTarget = Math.max(1, Number(shop.reward_target ?? 8) || 8);
    const pointsTarget = parsePointsTarget(shop.points_target);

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
    if (due.length === 0) continue;

    let cursor = 0;
    const workers = Array.from(
      { length: Math.min(WORKERS, due.length) },
      async () => {
        for (;;) {
          const idx = cursor++;
          if (idx >= due.length) return;
          if (Date.now() - started > budgetMs) return;

          const member = due[idx];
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

          const message = cfg.message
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

          if (awarded) {
            await patchGoogleLoyaltyObject(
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

          const result = await deliverWalletMessage({
            memberId: member.id,
            shopId: shop.id,
            shopName: shop.name || "",
            message,
            idempotencyKey: `bday-msg-${member.id}-${currentYear}`,
          });

          if (result.ok || awarded) {
            sent += 1;
            await admin
              .from("members")
              .update({ birthday_sent_year: currentYear })
              .eq("id", member.id)
              .eq("shop_id", shop.id);
          } else {
            failed += 1;
          }
        }
      }
    );
    await Promise.all(workers);
  }

  return {
    ok: true,
    sent,
    failed,
    shops: enabledShops.length,
    ...(migrationPending ? { migrationPending: true } : {}),
  };
}
