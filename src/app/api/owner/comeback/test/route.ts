import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { isGoogleWalletEnabled } from "@/lib/google-wallet";
import { isAppleWalletVerified } from "@/lib/apple-wallet";
import { appendCardLink, deliverWalletMessage } from "@/lib/wallet-notify";
import { comebackDefaultMessage } from "@/lib/card-messages";
import { parseBusinessCategory, parseNotificationLang } from "@/lib/shop-extras";
import { getSiteUrl } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;

const bodySchema = z.object({
  // Either a free-text query (name, phone, card link) or a picked member id.
  query: z.string().trim().max(200).optional(),
  member_id: z.string().uuid().optional(),
  // What the owner has in the box right now, saved or not.
  message: z.string().trim().max(300).optional(),
  days: z.coerce.number().int().min(1).max(365).optional(),
});

function render(
  template: string,
  vars: { name: string; shop: string; days: number }
): string {
  return template
    .replace(/\{name\}/g, vars.name)
    .replace(/\{shop\}/g, vars.shop)
    .replace(/\{days\}/g, String(vars.days))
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

/** Native wallet pushes settle inline inside POST, so GET returns null cleanly. */
export async function GET() {
  return NextResponse.json({ notification: null });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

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
    .select("id, name, reward_label, comeback_message, comeback_days, card_messages")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) {
    return NextResponse.json({ error: "no_shop" }, { status: 404 });
  }

  if (!isGoogleWalletEnabled() && !isAppleWalletVerified()) {
    return NextResponse.json({ error: "wallet_not_configured" }, { status: 503 });
  }

  type Candidate = {
    id: string;
    name: string | null;
    phone_last4: string | null;
    card_token: string | null;
    last_visit_at: string | null;
    created_at: string | null;
  };
  const fields = "id, name, phone_last4, card_token, last_visit_at, created_at";

  let candidates: Candidate[] = [];
  if (parsed.data.member_id) {
    const { data } = await admin
      .from("members")
      .select(fields)
      .eq("shop_id", shop.id)
      .eq("id", parsed.data.member_id)
      .limit(1);
    candidates = (data as Candidate[]) || [];
  } else {
    const query = (parsed.data.query || "").trim();
    if (!query) {
      return NextResponse.json({ error: "no_query" }, { status: 400 });
    }
    const token = cardTokenFrom(query);
    if (token) {
      const { data } = await admin
        .from("members")
        .select(fields)
        .eq("shop_id", shop.id)
        .eq("card_token", token)
        .limit(1);
      candidates = (data as Candidate[]) || [];
    }
    if (candidates.length === 0) {
      const digits = query.replace(/\D/g, "");
      if (digits.length >= 4) {
        const { data } = await admin
          .from("members")
          .select(fields)
          .eq("shop_id", shop.id)
          .eq("phone_last4", digits.slice(-4))
          .limit(6);
        candidates = (data as Candidate[]) || [];
      }
    }
    if (candidates.length === 0) {
      const { data } = await admin
        .from("members")
        .select(fields)
        .eq("shop_id", shop.id)
        .ilike("name", `%${query}%`)
        .limit(6);
      candidates = (data as Candidate[]) || [];
    }
  }

  if (candidates.length === 0) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (candidates.length > 1) {
    return NextResponse.json({
      multiple: candidates.map((c) => ({
        id: c.id,
        name: c.name,
        phone_last4: c.phone_last4,
      })),
    });
  }

  const member = candidates[0];
  const lastVisit = member.last_visit_at || member.created_at;
  const daysAway = lastVisit
    ? Math.max(0, Math.floor((Date.now() - new Date(lastVisit).getTime()) / DAY_MS))
    : null;
  const configuredDays =
    parsed.data.days && parsed.data.days > 0
      ? parsed.data.days
      : Number(shop.comeback_days) > 0
        ? Number(shop.comeback_days)
        : 21;
  // Always quote the member's actual days away instead of the configured threshold.
  const actualDays = daysAway !== null ? daysAway : configuredDays;

  const notifLang = parseNotificationLang(shop.card_messages);
  const category = parseBusinessCategory(shop.card_messages);
  const template =
    (parsed.data.message || "").trim() ||
    (shop.comeback_message || "").trim() ||
    comebackDefaultMessage({
      name: member.name || "",
      shopName: shop.name || "",
      days: actualDays,
      lang: notifLang,
      category,
    });
  const baseMessage = render(template, {
    name: member.name || "",
    shop: shop.name || "",
    days: actualDays,
  });
  const message = appendCardLink(baseMessage, member.card_token);
  const cardUrl = member.card_token
    ? `${getSiteUrl().replace(/\/+$/, "")}/c/${encodeURIComponent(member.card_token)}`
    : null;

  const result = await deliverWalletMessage({
    memberId: member.id,
    shopId: shop.id,
    shopName: shop.name || "",
    message,
    idempotencyKey: `comeback-test-${member.id}-${Date.now()}`,
  });

  return NextResponse.json({
    ok: result.ok,
    status: result.status,
    error: result.error || null,
    unreachable: result.ok ? 0 : 1,
    unreachable_reason: result.ok ? null : result.error || "no_pass",
    card_url: cardUrl,
    google_native: result.googleNative,
    apple_native: result.appleNative,
    notification_id: null,
    notification_status: result.ok ? "SENT" : null,
    apple: result.appleNative ? { status: "SENT", deviceCount: 1, error: null } : null,
    google: result.googleNative ? { status: "SENT", error: null } : null,
    wallet_message: result.error || null,
    member: { name: member.name, phone_last4: member.phone_last4 },
    member_id: member.id,
    days_away: actualDays,
    message,
    pass_id_tail:
      result.appleNative && result.googleNative
        ? "apple+google"
        : result.appleNative
          ? "apple"
          : "google",
  });
}
