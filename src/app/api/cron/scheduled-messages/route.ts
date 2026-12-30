import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { isPassletConfigured } from "@/lib/passlet";
import { isGoogleWalletEnabled } from "@/lib/google-wallet";
import { deliverWalletMessage } from "@/lib/wallet-notify";
import { isNearReward, memberBalance, shopUnit } from "@/lib/loyalty";
import {
  mergeCardMessages,
  parseScheduledMessages,
  type ScheduledMessageItem,
} from "@/lib/shop-extras";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_RECIPIENTS = 150;
const BUDGET_MS = 40_000;

interface ShopRow {
  id: string;
  name: string;
  reward_target: number;
  reward_label: string;
  loyalty_mode: string | null;
  points_target: number | null;
  comeback_days: number | null;
  card_messages: unknown;
}

interface MemberTarget {
  id: string;
  name: string | null;
  passlet_pass_id: string | null;
  last_visit_at: string | null;
  created_at: string | null;
  stamps: number | null;
  points: number | null;
}

function render(template: string, vars: { name: string; shop: string }) {
  return template
    .replace(/\{name\}/g, vars.name)
    .replace(/\{shop\}/g, vars.shop)
    .trim();
}

async function deliverScheduled(
  admin: ReturnType<typeof createAdminClient>,
  shop: ShopRow,
  item: { id: string; segment: string; text: string; query?: string | null }
): Promise<{ sent: number; failed: number; error?: string }> {
  if (!isPassletConfigured() && !isGoogleWalletEnabled()) {
    return { sent: 0, failed: 0, error: "passlet_not_configured" };
  }

  const { data: allRows } = await admin
    .from("members")
    .select("id, name, passlet_pass_id, last_visit_at, created_at, stamps, points")
    .eq("shop_id", shop.id);

  const all = (allRows as MemberTarget[]) || [];
  let matched = all;
  if (item.segment === "lapsed") {
    const days = Number(shop.comeback_days) > 0 ? Number(shop.comeback_days) : 21;
    const cutoff = Date.now() - days * DAY_MS;
    matched = all.filter((m) => {
      const ref = m.last_visit_at || m.created_at;
      return ref ? new Date(ref).getTime() < cutoff : false;
    });
  } else if (item.segment === "near") {
    const { unit, target } = shopUnit(shop);
    matched = all.filter((m) => isNearReward(memberBalance(m, unit), target, unit));
  } else if (item.segment === "one" && item.query) {
    const q = item.query.trim().toLowerCase();
    matched = all.filter((m) => (m.name || "").toLowerCase().includes(q));
  }

  const targets = matched
    .filter((m) => Boolean(m.passlet_pass_id) || isGoogleWalletEnabled())
    .slice(0, MAX_RECIPIENTS);
  let sent = 0;
  let failed = 0;
  let cursor = 0;
  const workerCount = Math.min(8, targets.length);
  const workers = Array.from({ length: workerCount }, async () => {
    for (;;) {
      const idx = cursor++;
      if (idx >= targets.length) return;
      const member = targets[idx];
      const msg = render(item.text, {
        name: member.name || "",
        shop: shop.name || "",
      });
      const res = await deliverWalletMessage({
        memberId: member.id,
        passletPassId: member.passlet_pass_id,
        shopName: shop.name || "",
        message: msg,
        idempotencyKey: `sched-${shop.id}-${item.id}-${member.id}`,
      });
      if (res.ok) sent += 1;
      else failed += 1;
    }
  });
  await Promise.all(workers);

  return { sent, failed };
}

/**
 * Daily cron processing scheduled wallet messages whose scheduled_for <= now().
 * Protected by CRON_SECRET Bearer token (fails closed).
 * Reads from `scheduled_messages` table when migrated AND from the zero-downtime
 * `shops.card_messages.scheduledMessages` JSONB queue.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, reason: "cron_secret_missing", processed: 0 },
      { status: 503 }
    );
  }
  const header = request.headers.get("authorization") || "";
  if (header !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const started = Date.now();
  const nowIso = new Date().toISOString();
  let processed = 0;
  let totalSent = 0;
  let totalFailed = 0;

  // 1. Dedicated scheduled_messages table (when migrated).
  try {
    const { data: dueRows, error: tableErr } = await admin
      .from("scheduled_messages")
      .select("id, shop_id, segment, text, query, scheduled_for")
      .eq("status", "pending")
      .lte("scheduled_for", nowIso)
      .order("scheduled_for", { ascending: true })
      .limit(20);

    if (!tableErr && Array.isArray(dueRows)) {
      for (const row of dueRows) {
        if (Date.now() - started > BUDGET_MS) break;
        const { data: shop } = await admin
          .from("shops")
          .select(
            "id, name, reward_target, reward_label, loyalty_mode, points_target, comeback_days, card_messages"
          )
          .eq("id", row.shop_id)
          .maybeSingle();
        if (!shop) continue;
        const outcome = await deliverScheduled(admin, shop as ShopRow, row);
        await admin
          .from("scheduled_messages")
          .update({
            status: outcome.error && outcome.sent === 0 ? "failed" : "sent",
            sent_count: outcome.sent,
            failed_count: outcome.failed,
            error: outcome.error || null,
            sent_at: new Date().toISOString(),
          })
          .eq("id", row.id);
        processed += 1;
        totalSent += outcome.sent;
        totalFailed += outcome.failed;
      }
    }
  } catch {
    // Table not yet created — JSONB queue below handles pending items.
  }

  // 2. JSONB fallback queue inside shops.card_messages.
  const { data: shops } = await admin
    .from("shops")
    .select(
      "id, name, reward_target, reward_label, loyalty_mode, points_target, comeback_days, card_messages"
    );

  for (const shop of (shops as ShopRow[] | null) || []) {
    if (Date.now() - started > BUDGET_MS) break;
    const queue = parseScheduledMessages(shop.card_messages);
    const hasDue = queue.some(
      (item) => item.status === "pending" && item.scheduledFor <= nowIso
    );
    if (!hasDue) continue;

    const updatedQueue: ScheduledMessageItem[] = [];
    for (const item of queue) {
      if (
        item.status === "pending" &&
        item.scheduledFor <= nowIso &&
        Date.now() - started <= BUDGET_MS
      ) {
        const outcome = await deliverScheduled(admin, shop, item);
        updatedQueue.push({
          ...item,
          status: outcome.error && outcome.sent === 0 ? "failed" : "sent",
          sentAt: new Date().toISOString(),
          sentCount: outcome.sent,
          failedCount: outcome.failed,
          error: outcome.error,
        });
        processed += 1;
        totalSent += outcome.sent;
        totalFailed += outcome.failed;
      } else {
        updatedQueue.push(item);
      }
    }

    await admin
      .from("shops")
      .update({
        card_messages: mergeCardMessages(shop.card_messages, {
          scheduledMessages: updatedQueue,
        }),
      })
      .eq("id", shop.id);
  }

  return NextResponse.json({
    ok: true,
    processed,
    sent: totalSent,
    failed: totalFailed,
  });
}
