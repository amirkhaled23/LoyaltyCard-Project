import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  isGoogleWalletEnabled,
  sendGoogleWalletMessage,
} from "@/lib/google-wallet";
import {
  isAppleWalletEnabled,
  sendAppleWalletBroadcast,
} from "@/lib/apple-wallet";
import { isNearReward, memberBalance, shopUnit } from "@/lib/loyalty";
import {
  mergeCardMessages,
  parseScheduledMessages,
  type ScheduledMessageItem,
} from "@/lib/shop-extras";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;
// One request never fans out further than this: a shop with thousands of
// members gets its first batch and a clear number, not a silent timeout.
const MAX_RECIPIENTS = 200;

const bodySchema = z.object({
  segment: z.enum(["all", "lapsed", "near", "one"]),
  text: z.string().trim().min(1).max(180),
  member_id: z.string().uuid().optional(),
  query: z.string().trim().max(200).optional(),
  /** A broadcast has to be asked for twice. */
  confirm: z.boolean().optional(),
  dry_run: z.boolean().optional(),
  /** Optional ISO datetime to schedule instead of sending right away. */
  scheduled_for: z.string().trim().max(64).optional(),
});

async function getOwnerShop() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };

  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("id, name, reward_target, reward_label, loyalty_mode, points_target, comeback_days, card_messages")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!shop) return { error: NextResponse.json({ error: "no_shop" }, { status: 404 }) };
  return { admin, shop };
}

export async function GET() {
  const ctx = await getOwnerShop();
  if ("error" in ctx) return ctx.error;
  const { admin, shop } = ctx;

  // Prefer dedicated scheduled_messages table when migrated; fall back to JSONB.
  try {
    const { data, error } = await admin
      .from("scheduled_messages")
      .select("id, segment, text, query, scheduled_for, status, created_at, sent_at, sent_count, failed_count, error")
      .eq("shop_id", shop.id)
      .order("scheduled_for", { ascending: true })
      .limit(50);
    if (!error && Array.isArray(data)) {
      const items: ScheduledMessageItem[] = data.map((r) => ({
        id: String(r.id),
        segment: r.segment as ScheduledMessageItem["segment"],
        text: String(r.text),
        query: r.query ? String(r.query) : undefined,
        scheduledFor: String(r.scheduled_for),
        status: r.status as ScheduledMessageItem["status"],
        createdAt: String(r.created_at),
        sentAt: r.sent_at ? String(r.sent_at) : undefined,
        sentCount: typeof r.sent_count === "number" ? r.sent_count : undefined,
        failedCount: typeof r.failed_count === "number" ? r.failed_count : undefined,
        error: r.error ? String(r.error) : undefined,
      }));
      return NextResponse.json({ items, storage: "table" });
    }
  } catch {
    // Fallback below
  }

  return NextResponse.json({
    items: parseScheduledMessages(shop.card_messages),
    storage: "jsonb",
  });
}

export async function DELETE(request: Request) {
  const ctx = await getOwnerShop();
  if ("error" in ctx) return ctx.error;
  const { admin, shop } = ctx;

  const url = new URL(request.url);
  const id = (url.searchParams.get("id") || "").trim();
  if (!id) return NextResponse.json({ error: "missing_id" }, { status: 400 });

  // Try dedicated table first.
  try {
    const { data, error } = await admin
      .from("scheduled_messages")
      .update({ status: "cancelled" })
      .eq("id", id)
      .eq("shop_id", shop.id)
      .eq("status", "pending")
      .select("id");
    if (!error && data && data.length > 0) {
      return NextResponse.json({ ok: true, id });
    }
    if (!error) {
      // Table exists — check JSONB fallback too just in case.
    }
  } catch {
    // Fallback below
  }

  const existing = parseScheduledMessages(shop.card_messages);
  let changed = false;
  const next = existing.map((item) => {
    if (item.id === id && item.status === "pending") {
      changed = true;
      return { ...item, status: "cancelled" as const };
    }
    return item;
  });
  if (!changed) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  await admin
    .from("shops")
    .update({
      card_messages: mergeCardMessages(shop.card_messages, {
        scheduledMessages: next,
      }),
    })
    .eq("id", shop.id);

  return NextResponse.json({ ok: true, id });
}

interface Target {
  id: string;
  name: string | null;
  phone_last4: string | null;
  last_visit_at: string | null;
  created_at: string | null;
  stamps: number | null;
  points?: number | null;
}

function render(template: string, vars: { name: string; shop: string }) {
  return template
    .replace(/\{name\}/g, vars.name)
    .replace(/\{shop\}/g, vars.shop)
    .trim();
}

/** A card link, a bare token, or something people typed. */
function cardTokenFrom(query: string): string | null {
  const trimmed = query.trim();
  if (!trimmed) return null;
  const slash = trimmed.lastIndexOf("/c/");
  if (slash > -1) return trimmed.slice(slash + 3).split(/[?#\s]/)[0] || null;
  if (/^[A-Za-z0-9_-]{8,}$/.test(trimmed) && !/^\d+$/.test(trimmed)) return trimmed;
  return null;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("id, name, reward_target, reward_label, loyalty_mode, points_target, comeback_days, card_messages")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!shop) return NextResponse.json({ error: "no_shop" }, { status: 404 });

  // Schedule for later instead of sending immediately.
  if (parsed.data.scheduled_for && !parsed.data.dry_run) {
    const when = new Date(parsed.data.scheduled_for);
    if (Number.isNaN(when.getTime()) || when.getTime() < Date.now() + 60_000) {
      return NextResponse.json(
        { error: "invalid_schedule_time" },
        { status: 400 }
      );
    }
    const iso = when.toISOString();
    const nowIso = new Date().toISOString();
    const item: ScheduledMessageItem = {
      id: randomUUID(),
      segment: parsed.data.segment,
      text: parsed.data.text,
      query: parsed.data.segment === "one" ? parsed.data.query?.trim() : undefined,
      scheduledFor: iso,
      status: "pending",
      createdAt: nowIso,
    };

    // Prefer dedicated table if migrated; otherwise fall back to JSONB queue.
    try {
      const { data: inserted, error: insertErr } = await admin
        .from("scheduled_messages")
        .insert({
          id: item.id,
          shop_id: shop.id,
          segment: item.segment,
          text: item.text,
          query: item.query || null,
          scheduled_for: item.scheduledFor,
          status: "pending",
        })
        .select("id")
        .maybeSingle();
      if (!insertErr && inserted) {
        return NextResponse.json({ ok: true, scheduled: true, item, storage: "table" });
      }
    } catch {
      // Fall back to JSONB queue below.
    }

    const existing = parseScheduledMessages(shop.card_messages);
    const nextQueue = [...existing, item];
    const { error: updateErr } = await admin
      .from("shops")
      .update({
        card_messages: mergeCardMessages(shop.card_messages, {
          scheduledMessages: nextQueue,
        }),
      })
      .eq("id", shop.id);
    if (updateErr) {
      return NextResponse.json({ error: "schedule_save_failed" }, { status: 500 });
    }
    return NextResponse.json({ ok: true, scheduled: true, item, storage: "jsonb" });
  }

  const fields =
    "id, name, phone_last4, last_visit_at, created_at, stamps, points";

  // One named member, by id or by what the owner typed.
  if (parsed.data.segment === "one") {
    let targets: Target[] = [];
    if (parsed.data.member_id) {
      const { data } = await admin
        .from("members")
        .select(fields)
        .eq("shop_id", shop.id)
        .eq("id", parsed.data.member_id)
        .limit(1);
      targets = (data as Target[]) || [];
    } else {
      const query = (parsed.data.query || "").trim();
      if (!query) return NextResponse.json({ error: "no_query" }, { status: 400 });
      const token = cardTokenFrom(query);
      if (token) {
        const { data } = await admin
          .from("members")
          .select(fields)
          .eq("shop_id", shop.id)
          .eq("card_token", token)
          .limit(1);
        targets = (data as Target[]) || [];
      }
      if (targets.length === 0) {
        const digits = query.replace(/\D/g, "");
        if (digits.length >= 4) {
          const { data } = await admin
            .from("members")
            .select(fields)
            .eq("shop_id", shop.id)
            .eq("phone_last4", digits.slice(-4))
            .limit(6);
          targets = (data as Target[]) || [];
        }
      }
      if (targets.length === 0) {
        const { data } = await admin
          .from("members")
          .select(fields)
          .eq("shop_id", shop.id)
          .ilike("name", `%${query}%`)
          .limit(6);
        targets = (data as Target[]) || [];
      }
      if (targets.length > 1) {
        return NextResponse.json({
          multiple: targets.map((t) => ({
            id: t.id,
            name: t.name,
            phone_last4: t.phone_last4,
          })),
        });
      }
      if (targets.length === 0) {
        return NextResponse.json({ error: "not_found" }, { status: 404 });
      }
    }
    if (targets.length === 0) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    const walletsReady = isGoogleWalletEnabled() || isAppleWalletEnabled();
    if (!walletsReady) {
      return NextResponse.json(
        { error: "wallet_not_configured" },
        { status: 503 }
      );
    }
    return send(shop, targets, parsed.data, 0, 1, 1);
  }

  // Everyone on the roster, so the UI knows both how many customers match the
  // segment and how many can be reached by Seal's native wallets.
  const { data: allRows } = await admin
    .from("members")
    .select(fields)
    .eq("shop_id", shop.id);

  const walletsReady = isGoogleWalletEnabled() || isAppleWalletEnabled();
  const allMembers = (allRows as Target[]) || [];
  const total = allMembers.length;
  const withPass = walletsReady ? total : 0;

  let matched = allMembers;
  if (parsed.data.segment === "lapsed") {
    const days = Number(shop.comeback_days) > 0 ? Number(shop.comeback_days) : 21;
    const cutoff = Date.now() - days * DAY_MS;
    matched = allMembers.filter((m) => {
      const reference = m.last_visit_at || m.created_at;
      if (!reference) return false;
      return new Date(reference).getTime() < cutoff;
    });
  } else if (parsed.data.segment === "near") {
    // Match the shop's own unit: 1 stamp left on stamps, or >= 80% on points.
    const { unit, target } = shopUnit(shop);
    matched = allMembers.filter((m) =>
      isNearReward(memberBalance(m, unit), target, unit)
    );
  }

  const targets = walletsReady ? matched : [];

  return send(shop, targets, parsed.data, total, withPass, matched.length);
}

async function send(
  shop: { id: string; name: string; reward_target: number },
  targets: Target[],
  input: {
    segment: string;
    text: string;
    confirm?: boolean;
    dry_run?: boolean;
  },
  totalMembers: number,
  withPass: number,
  matchedCount: number
) {
  const count = targets.length;

  if (input.dry_run) {
    return NextResponse.json({
      count,
      total: totalMembers,
      with_pass: withPass,
      matched: matchedCount,
      sample: targets.slice(0, 6).map((m) => ({
        id: m.id,
        name: m.name,
        phone_last4: m.phone_last4,
      })),
    });
  }

  // A broadcast is never one tap: the caller has to say yes to a number first.
  if (input.segment === "all" && !input.confirm) {
    return NextResponse.json({ needs_confirm: true, count }, { status: 409 });
  }
  if (count === 0) return NextResponse.json({ count: 0, sent: 0, failed: 0, google_native: 0, results: [] });
  if (!isGoogleWalletEnabled() && !isAppleWalletEnabled()) {
    return NextResponse.json({ error: "wallet_not_configured" }, { status: 503 });
  }

  const gwEnabled = isGoogleWalletEnabled();
  const apEnabled = isAppleWalletEnabled();
  const batch = targets.slice(0, MAX_RECIPIENTS);
  const renderedMessages = batch.map((member) => ({
    memberId: member.id,
    message: render(input.text, {
      name: member.name || "",
      shop: shop.name || "",
    }),
  }));

  // Multiplex all Apple Wallet pushes over one HTTP/2 TLS connection while
  // sending Google Wallet TEXT_AND_NOTIFY messages concurrently.
  const applePromise = apEnabled
    ? sendAppleWalletBroadcast({
        shopId: shop.id,
        messages: renderedMessages,
      })
    : Promise.resolve(new Set<string>());

  const gwResults: Array<{ ok: boolean; status: number }> = new Array(batch.length).fill({
    ok: false,
    status: 0,
  });

  const googlePromise = (async () => {
    if (!gwEnabled) return;
    let cursor = 0;
    const workerCount = Math.min(8, batch.length);
    const workers = Array.from({ length: workerCount }, async () => {
      for (;;) {
        const idx = cursor++;
        if (idx >= batch.length) return;
        const item = renderedMessages[idx];
        let res = await sendGoogleWalletMessage({
          memberId: item.memberId,
          shopName: shop.name || "",
          body: item.message,
        });
        if (!res.ok && (res.status === 0 || res.status >= 500)) {
          await new Promise((resolve) => setTimeout(resolve, 250));
          res = await sendGoogleWalletMessage({
            memberId: item.memberId,
            shopName: shop.name || "",
            body: item.message,
          });
        }
        gwResults[idx] = { ok: res.ok, status: res.status };
      }
    });
    await Promise.all(workers);
  })();

  const [applePushedSet] = await Promise.all([applePromise, googlePromise]);

  const results: {
    id: string;
    name: string | null;
    status: string;
    google_native?: boolean;
    apple_native?: boolean;
    error: string | null;
  }[] = new Array(batch.length);
  let sent = 0;
  let failed = 0;
  let googleNative = 0;
  let appleNative = 0;

  for (let idx = 0; idx < batch.length; idx++) {
    const member = batch[idx];
    const gwOk = gwResults[idx].ok;
    const gwStatus = gwResults[idx].status;
    const apOk = applePushedSet.has(member.id);

    if (gwOk || apOk) {
      sent += 1;
      if (gwOk) googleNative += 1;
      if (apOk) appleNative += 1;
      results[idx] = {
        id: member.id,
        name: member.name,
        status: "sent",
        google_native: gwOk,
        apple_native: apOk,
        error: null,
      };
    } else {
      failed += 1;
      results[idx] = {
        id: member.id,
        name: member.name,
        status: "failed",
        google_native: false,
        apple_native: false,
        error: gwStatus === 429 ? "google_daily_cap" : "no_pass",
      };
    }
  }

  if (input.segment === "one" && sent === 0 && results[0]?.error === "no_pass") {
    return NextResponse.json(
      { error: "no_pass", member: { name: targets[0]?.name } },
      { status: 409 }
    );
  }

  return NextResponse.json({
    count,
    sent,
    failed,
    google_native: googleNative,
    apple_native: appleNative,
    capped: count > MAX_RECIPIENTS,
    results: results.slice(0, 60),
  });
}
