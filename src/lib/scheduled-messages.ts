/**
 * Shared processor for due scheduled wallet messages.
 *
 * Used by:
 * - /api/cron/scheduled-messages (every 5 minutes)
 * - /app/layout.tsx owner-app safety net (throttled per shop)
 * - GET /api/owner/messages (ensures fresh state when owner views Messages)
 *
 * Guarantees nothing is sent twice via:
 * 1. An in-process `inFlightIds` Set.
 * 2. Atomic conditional DB claim (`status = 'pending' -> 'sending'`, or
 *    `sent_at IS NULL -> now()` if the DB check constraint predates migration).
 * 3. Per-member idempotency keys passed to `deliverWalletMessage`.
 */
import { createAdminClient } from "@/lib/supabase/server";
import { isGoogleWalletEnabled } from "@/lib/google-wallet";
import { isAppleWalletVerified } from "@/lib/apple-wallet";
import {
  appendCardLink,
  deliverWalletMessage,
  getDeliverablePassMemberIds,
} from "@/lib/wallet-notify";
import { isNearReward, memberBalance, shopUnit } from "@/lib/loyalty";
import {
  mergeCardMessages,
  parseScheduledMessages,
  type ScheduledMessageItem,
} from "@/lib/shop-extras";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_RECIPIENTS = 150;
const STUCK_SENDING_MS = 5 * 60 * 1000;
const SHOP_TRIGGER_THROTTLE_MS = 30 * 1000;

const inFlightIds = new Set<string>();
const lastShopCheckMs = new Map<string, number>();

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
  card_token: string | null;
  last_visit_at: string | null;
  created_at: string | null;
  stamps: number | null;
  points: number | null;
}

interface DeliveryOutcome {
  sent: number;
  failed: number;
  unreachable: number;
  unreachableReasons: Record<string, number>;
  error?: string;
}

function render(template: string, vars: { name: string; shop: string }) {
  return template
    .replace(/\{name\}/g, vars.name)
    .replace(/\{shop\}/g, vars.shop)
    .trim();
}

function isMissingColumnError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === "42703" ||
    err.code === "PGRST204" ||
    /column .*(does not exist|schema cache)/i.test(err.message || "")
  );
}

function isCheckViolation(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return err.code === "23514" || /check constraint/i.test(err.message || "");
}

function addReason(reasons: Record<string, number>, key: string, count = 1) {
  if (count <= 0) return;
  reasons[key] = (reasons[key] || 0) + count;
}

async function deliverScheduled(
  admin: ReturnType<typeof createAdminClient>,
  shop: ShopRow,
  item: { id: string; segment: string; text: string; query?: string | null }
): Promise<DeliveryOutcome> {
  const unreachableReasons: Record<string, number> = {};

  if (!isGoogleWalletEnabled() && !isAppleWalletVerified()) {
    return {
      sent: 0,
      failed: 0,
      unreachable: 0,
      unreachableReasons,
      error: "wallet_not_configured",
    };
  }

  const { data: allRows } = await admin
    .from("members")
    .select("id, name, card_token, last_visit_at, created_at, stamps, points")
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

  const passSets = await getDeliverablePassMemberIds(shop.id);
  const deliverable: MemberTarget[] = [];
  let noPassCount = 0;

  for (const m of matched) {
    if (passSets.deliverable.has(m.id)) {
      deliverable.push(m);
    } else {
      noPassCount += 1;
    }
  }
  addReason(unreachableReasons, "no_pass", noPassCount);

  if (deliverable.length === 0) {
    return {
      sent: 0,
      failed: 0,
      unreachable: noPassCount,
      unreachableReasons,
      error: matched.length === 0 ? "no_recipients" : "no_pass",
    };
  }

  const targets = deliverable.slice(0, MAX_RECIPIENTS);
  let sent = 0;
  let failed = 0;
  let cursor = 0;
  const workerCount = Math.min(8, targets.length);
  const workers = Array.from({ length: workerCount }, async () => {
    for (;;) {
      const idx = cursor++;
      if (idx >= targets.length) return;
      const member = targets[idx];
      const baseMsg = render(item.text, {
        name: member.name || "",
        shop: shop.name || "",
      });
      const msg = appendCardLink(baseMsg, member.card_token);
      const res = await deliverWalletMessage({
        memberId: member.id,
        shopId: shop.id,
        shopName: shop.name || "",
        message: msg,
        idempotencyKey: `sched-${shop.id}-${item.id}-${member.id}`,
      });
      if (res.ok) {
        sent += 1;
      } else {
        failed += 1;
        const reason = res.error || "delivery_failed";
        addReason(unreachableReasons, reason, 1);
      }
    }
  });
  await Promise.all(workers);

  const unreachable = Object.values(unreachableReasons).reduce((a, b) => a + b, 0);
  const primaryError =
    sent === 0
      ? Object.keys(unreachableReasons)[0] || "delivery_failed"
      : undefined;

  return { sent, failed, unreachable, unreachableReasons, error: primaryError };
}

async function claimTableRow(
  admin: ReturnType<typeof createAdminClient>,
  rowId: string,
  nowIso: string
): Promise<boolean> {
  if (inFlightIds.has(rowId)) return false;

  const { data: claimed, error } = await admin
    .from("scheduled_messages")
    .update({ status: "sending" })
    .eq("id", rowId)
    .eq("status", "pending")
    .select("id");

  if (!error) {
    if (claimed && claimed.length > 0) {
      inFlightIds.add(rowId);
      return true;
    }
    return false;
  }

  // Fallback when DB check constraint predates migration 20270101_messaging_fixes.sql
  if (isCheckViolation(error)) {
    const { data: fallbackClaim, error: fbErr } = await admin
      .from("scheduled_messages")
      .update({ sent_at: nowIso })
      .eq("id", rowId)
      .eq("status", "pending")
      .is("sent_at", null)
      .select("id");
    if (!fbErr && fallbackClaim && fallbackClaim.length > 0) {
      inFlightIds.add(rowId);
      return true;
    }
  }

  return false;
}

async function finalizeTableRow(
  admin: ReturnType<typeof createAdminClient>,
  rowId: string,
  outcome: DeliveryOutcome,
  finishedIso: string
): Promise<void> {
  const finalStatus = outcome.sent === 0 ? "failed" : "sent";
  const basePayload = {
    status: finalStatus,
    sent_count: outcome.sent,
    failed_count: outcome.failed,
    error: outcome.error || null,
    sent_at: finishedIso,
  };
  const { error } = await admin
    .from("scheduled_messages")
    .update({
      ...basePayload,
      unreachable_count: outcome.unreachable,
      unreachable_reasons:
        Object.keys(outcome.unreachableReasons).length > 0
          ? outcome.unreachableReasons
          : null,
    })
    .eq("id", rowId);

  if (error && isMissingColumnError(error)) {
    await admin.from("scheduled_messages").update(basePayload).eq("id", rowId);
  }
}

async function recordScheduledRun(
  admin: ReturnType<typeof createAdminClient>,
  shopId: string,
  stats: { processed: number; sent: number; failed: number; unreachable: number },
  runIso: string
): Promise<void> {
  try {
    const { data: fresh } = await admin
      .from("shops")
      .select("card_messages")
      .eq("id", shopId)
      .maybeSingle();
    if (!fresh) return;
    await admin
      .from("shops")
      .update({
        card_messages: mergeCardMessages(fresh.card_messages, {
          automationRuns: {
            scheduled: {
              lastRunAt: runIso,
              processed: stats.processed,
              sent: stats.sent,
              failed: stats.failed,
              unreachable: stats.unreachable,
            },
          },
        }),
      })
      .eq("id", shopId);
  } catch {
    // Non-fatal: run metadata must never break delivery.
  }
}

export async function processDueScheduledMessages(opts?: {
  shopId?: string;
  budgetMs?: number;
}): Promise<{
  ok: boolean;
  processed: number;
  sent: number;
  failed: number;
  unreachable: number;
}> {
  const admin = createAdminClient();
  const started = Date.now();
  const budgetMs = opts?.budgetMs ?? 40_000;
  const nowIso = new Date().toISOString();
  const staleSendingIso = new Date(started - STUCK_SENDING_MS).toISOString();
  const shopStats = new Map<
    string,
    { processed: number; sent: number; failed: number; unreachable: number }
  >();

  let processed = 0;
  let totalSent = 0;
  let totalFailed = 0;
  let totalUnreachable = 0;

  const bump = (shopId: string, outcome: DeliveryOutcome) => {
    const cur = shopStats.get(shopId) || {
      processed: 0,
      sent: 0,
      failed: 0,
      unreachable: 0,
    };
    cur.processed += 1;
    cur.sent += outcome.sent;
    cur.failed += outcome.failed;
    cur.unreachable += outcome.unreachable;
    shopStats.set(shopId, cur);
    processed += 1;
    totalSent += outcome.sent;
    totalFailed += outcome.failed;
    totalUnreachable += outcome.unreachable;
  };

  // 1. Dedicated scheduled_messages table (when migrated).
  try {
    // Recover stuck 'sending' rows older than 5 minutes before checking due items.
    let resetQuery = admin
      .from("scheduled_messages")
      .update({ status: "failed", error: "sending_timeout", sent_at: nowIso })
      .eq("status", "sending")
      .lte("scheduled_for", staleSendingIso);
    if (opts?.shopId) resetQuery = resetQuery.eq("shop_id", opts.shopId);
    await resetQuery;

    let dueQuery = admin
      .from("scheduled_messages")
      .select("id, shop_id, segment, text, query, scheduled_for")
      .eq("status", "pending")
      .lte("scheduled_for", nowIso)
      .order("scheduled_for", { ascending: true })
      .limit(20);
    if (opts?.shopId) dueQuery = dueQuery.eq("shop_id", opts.shopId);

    const { data: dueRows, error: tableErr } = await dueQuery;
    if (!tableErr && Array.isArray(dueRows)) {
      for (const row of dueRows) {
        if (Date.now() - started > budgetMs) break;
        const claimed = await claimTableRow(admin, row.id, nowIso);
        if (!claimed) continue;
        try {
          const { data: shop } = await admin
            .from("shops")
            .select(
              "id, name, reward_target, reward_label, loyalty_mode, points_target, comeback_days, card_messages"
            )
            .eq("id", row.shop_id)
            .maybeSingle();
          if (!shop) {
            await finalizeTableRow(
              admin,
              row.id,
              {
                sent: 0,
                failed: 0,
                unreachable: 0,
                unreachableReasons: {},
                error: "shop_not_found",
              },
              new Date().toISOString()
            );
            continue;
          }
          const outcome = await deliverScheduled(admin, shop as ShopRow, row);
          await finalizeTableRow(admin, row.id, outcome, new Date().toISOString());
          bump(row.shop_id, outcome);
        } finally {
          inFlightIds.delete(row.id);
        }
      }
    }
  } catch {
    // Table not yet created — JSONB queue below handles pending items.
  }

  // 2. JSONB queue inside shops.card_messages.
  try {
    let shopsQuery = admin
      .from("shops")
      .select(
        "id, name, reward_target, reward_label, loyalty_mode, points_target, comeback_days, card_messages"
      );
    if (opts?.shopId) shopsQuery = shopsQuery.eq("id", opts.shopId);

    const { data: shops } = await shopsQuery;

    for (const shop of (shops as ShopRow[] | null) || []) {
      if (Date.now() - started > budgetMs) break;
      const queue = parseScheduledMessages(shop.card_messages);
      const dueIds = queue
        .filter((item) => {
          if (item.status === "sending" && item.startedAt) {
            return item.startedAt <= staleSendingIso && !inFlightIds.has(item.id);
          }
          return (
            item.status === "pending" &&
            item.scheduledFor <= nowIso &&
            !inFlightIds.has(item.id)
          );
        })
        .map((i) => i.id);

      if (dueIds.length === 0) continue;

      // Mark due items as sending before delivery to guard against duplicate sends.
      const claimIso = new Date().toISOString();
      const claimedIds: string[] = [];
      const stuckTimedOutIds: string[] = [];
      const claimedQueue: ScheduledMessageItem[] = queue.map((item) => {
        if (!dueIds.includes(item.id)) return item;
        if (item.status === "sending") {
          stuckTimedOutIds.push(item.id);
          return {
            ...item,
            status: "failed" as const,
            error: "sending_timeout",
            sentAt: claimIso,
          };
        }
        inFlightIds.add(item.id);
        claimedIds.push(item.id);
        return { ...item, status: "sending" as const, startedAt: claimIso };
      });

      if (claimedIds.length === 0 && stuckTimedOutIds.length === 0) continue;

      await admin
        .from("shops")
        .update({
          card_messages: mergeCardMessages(shop.card_messages, {
            scheduledMessages: claimedQueue,
          }),
        })
        .eq("id", shop.id);

      const outcomes = new Map<string, DeliveryOutcome>();
      try {
        for (const itemId of claimedIds) {
          if (Date.now() - started > budgetMs) break;
          const item = claimedQueue.find((x) => x.id === itemId);
          if (!item) continue;
          const outcome = await deliverScheduled(admin, shop, item);
          outcomes.set(itemId, outcome);
          bump(shop.id, outcome);
        }
      } finally {
        for (const id of claimedIds) inFlightIds.delete(id);
      }

      if (outcomes.size > 0) {
        const finishedIso = new Date().toISOString();
        const { data: freshShop } = await admin
          .from("shops")
          .select("card_messages")
          .eq("id", shop.id)
          .maybeSingle();
        const latestQueue = parseScheduledMessages(
          freshShop?.card_messages ?? shop.card_messages
        );
        const finalQueue: ScheduledMessageItem[] = latestQueue.map((item) => {
          const outcome = outcomes.get(item.id);
          if (!outcome) return item;
          return {
            ...item,
            status: outcome.sent === 0 ? ("failed" as const) : ("sent" as const),
            sentAt: finishedIso,
            sentCount: outcome.sent,
            failedCount: outcome.failed,
            unreachableCount: outcome.unreachable,
            ...(Object.keys(outcome.unreachableReasons).length > 0
              ? { unreachableReasons: outcome.unreachableReasons }
              : {}),
            error: outcome.error,
          };
        });
        await admin
          .from("shops")
          .update({
            card_messages: mergeCardMessages(
              freshShop?.card_messages ?? shop.card_messages,
              { scheduledMessages: finalQueue }
            ),
          })
          .eq("id", shop.id);
      }
    }
  } catch (err) {
    console.error(
      "[scheduled-messages] JSONB queue error:",
      err instanceof Error ? err.message : String(err)
    );
  }

  // Record last-run metadata per shop that was processed (or for the single shop on cron runs).
  const runIso = new Date().toISOString();
  if (shopStats.size > 0) {
    await Promise.all(
      Array.from(shopStats.entries()).map(([sid, st]) =>
        recordScheduledRun(admin, sid, st, runIso)
      )
    );
  } else if (!opts?.shopId) {
    // Full cron sweep ran with 0 due items: record last-run heartbeat on all shops.
    try {
      const { data: allShops } = await admin
        .from("shops")
        .select("id, card_messages")
        .limit(50);
      await Promise.all(
        (allShops || []).map((s) =>
          admin
            .from("shops")
            .update({
              card_messages: mergeCardMessages(s.card_messages, {
                automationRuns: {
                  scheduled: {
                    lastRunAt: runIso,
                    processed: 0,
                    sent: 0,
                    failed: 0,
                    unreachable: 0,
                  },
                },
              }),
            })
            .eq("id", s.id)
        )
      );
    } catch {
      // Non-fatal heartbeat update.
    }
  }

  return {
    ok: true,
    processed,
    sent: totalSent,
    failed: totalFailed,
    unreachable: totalUnreachable,
  };
}

/**
 * Throttled safety-net trigger invoked from owner app requests via Next `after()`.
 * Checks at most once every 30s per shop in-memory so normal navigation stays fast
 * while ensuring any due scheduled message fires promptly even if cron is delayed.
 */
export async function triggerDueScheduledMessagesForShop(shopId: string): Promise<void> {
  if (!shopId) return;
  const now = Date.now();
  const last = lastShopCheckMs.get(shopId) ?? 0;
  if (now - last < SHOP_TRIGGER_THROTTLE_MS) return;
  lastShopCheckMs.set(shopId, now);
  try {
    await processDueScheduledMessages({ shopId, budgetMs: 15_000 });
  } catch (err) {
    console.warn(
      "[scheduled-messages] Owner safety net failed:",
      err instanceof Error ? err.message : String(err)
    );
  }
}
