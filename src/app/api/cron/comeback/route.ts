import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { isGoogleWalletEnabled } from "@/lib/google-wallet";
import { isAppleWalletEnabled } from "@/lib/apple-wallet";
import { deliverWalletMessage } from "@/lib/wallet-notify";
import { comebackDefaultMessage } from "@/lib/card-messages";
import { parseBusinessCategory, parseNotificationLang } from "@/lib/shop-extras";
import { runBirthdayCron } from "@/lib/birthday-cron";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Do not nudge the same member twice inside this window. */
const COOLDOWN_MS = 45 * DAY_MS;
/** A run has a fixed budget: every nudge is a network round trip. */
const MAX_PER_SHOP = 60;
const BUDGET_MS = 40_000;
/** Recipients in flight at once: the sends are network waits, not CPU work. */
const WORKERS = 8;

const DEFAULT_LINE = (
  name: string,
  shop: string,
  days: number,
  lang: "en" | "ar"
) =>
  lang === "en"
    ? `Hey ${name}, it's been ${days} days since your last visit at ${shop} — we miss you!`
    : `${name}، بقالك ${days} يوم مجيتش ${shop}. وحشتنا، عدّي علينا قريب!`;

function render(template: string, vars: { name: string; shop: string; days: number }) {
  return template
    .replace(/\{name\}/g, vars.name)
    .replace(/\{shop\}/g, vars.shop)
    .replace(/\{days\}/g, String(vars.days))
    .trim();
}

/**
 * The daily come-back run. Vercel calls this on the schedule in vercel.json and
 * sends the CRON_SECRET as a bearer token. It nudges members of every shop that
 * switched the feature on, once each, and never more than one run at a time.
 *
 * It fails closed: no CRON_SECRET means no run. This route sends wallet messages
 * to real customers, so a missing variable has to stop it, not open it to anyone
 * who knows the URL.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error(
      "[comeback] CRON_SECRET is not set - refusing to run. Set it in Vercel and call this route with Authorization: Bearer <secret>."
    );
    return NextResponse.json(
      { ok: false, reason: "cron_secret_missing", nudged: 0 },
      { status: 503 }
    );
  }

  const header = request.headers.get("authorization") || "";
  if (header !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!isGoogleWalletEnabled() && !isAppleWalletEnabled()) {
    return NextResponse.json({
      ok: false,
      reason: "wallet_not_configured",
      nudged: 0,
    });
  }

  const admin = createAdminClient();
  const started = Date.now();

  const { data: shops, error: shopError } = await admin
    .from("shops")
    .select(
      "id, name, reward_label, comeback_enabled, comeback_days, comeback_message, card_messages"
    )
    .eq("comeback_enabled", true);

  if (shopError) {
    // The column only exists after the migration; a missing one means nobody
    // has switched the feature on yet.
    return NextResponse.json({ ok: true, nudged: 0, shops: 0 });
  }

  let nudged = 0;
  let failed = 0;
  const now = Date.now();

  for (const shop of shops || []) {
    if (Date.now() - started > BUDGET_MS) break;
    const days = Number(shop.comeback_days) > 0 ? Number(shop.comeback_days) : 21;
    const cutoff = new Date(now - days * DAY_MS).toISOString();
    const cooldown = new Date(now - COOLDOWN_MS).toISOString();

    const { data: members } = await admin
      .from("members")
      .select("id, name, last_visit_at, created_at, comeback_nudged_at")
      .eq("shop_id", shop.id)
      .or(
        `last_visit_at.lte.${cutoff},and(last_visit_at.is.null,created_at.lte.${cutoff})`
      )
      .order("last_visit_at", { ascending: true, nullsFirst: false })
      .limit(MAX_PER_SHOP);

    const due = (members || []).filter((m) => {
      const last = m.last_visit_at || m.created_at;
      if (!last || new Date(last).getTime() > now - days * DAY_MS) return false;
      if (m.comeback_nudged_at && new Date(m.comeback_nudged_at).toISOString() > cooldown) {
        return false;
      }
      return true;
    });

    // Eight at a time, like the other two send paths. One at a time meant a
    // nudge took about a second and a half each, so a 40s budget covered only
    // the first couple of dozen members and quietly left the rest for tomorrow.
    let cursor = 0;
    const workerCount = Math.min(WORKERS, due.length);
    const workers = Array.from({ length: workerCount }, async () => {
      for (;;) {
        const idx = cursor++;
        if (idx >= due.length) return;
        if (Date.now() - started > BUDGET_MS) return;
        const member = due[idx];
        const notifLang = parseNotificationLang(shop.card_messages);
        const category = parseBusinessCategory(shop.card_messages);
        const template =
          (shop.comeback_message || "").trim() ||
          comebackDefaultMessage({
            name: member.name || "",
            shopName: shop.name || "",
            days,
            lang: notifLang,
            category,
          });
        const message = render(template, {
          name: member.name || "",
          shop: shop.name || "",
          days,
        });
        const result = await deliverWalletMessage({
          memberId: member.id,
          shopId: shop.id,
          shopName: shop.name || "",
          message,
          idempotencyKey: `comeback-${member.id}-${new Date(now).toISOString().slice(0, 10)}`,
        });
        if (result.ok) {
          nudged += 1;
          await admin
            .from("members")
            .update({ comeback_nudged_at: new Date().toISOString() })
            .eq("id", member.id);
        } else {
          failed += 1;
          // A missing scope or a refused pass is worth seeing once, not sixty times.
          if (failed === 1) {
            console.error("[comeback] first failure:", result.status, result.error);
          }
        }
      }
    });
    await Promise.all(workers);
  }

  const remainingMs = Math.max(5_000, BUDGET_MS - (Date.now() - started));
  const birthdayRes = await runBirthdayCron(remainingMs).catch(() => ({
    sent: 0,
    failed: 0,
  }));

  return NextResponse.json({
    ok: true,
    shops: (shops || []).length,
    nudged,
    failed,
    birthdaysSent: birthdayRes.sent,
    birthdaysFailed: birthdayRes.failed,
  });
}
