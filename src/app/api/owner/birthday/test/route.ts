import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { isGoogleWalletEnabled } from "@/lib/google-wallet";
import { isAppleWalletVerified } from "@/lib/apple-wallet";
import { appendCardLink, deliverWalletMessage } from "@/lib/wallet-notify";
import { birthdayDefaultMessage, stampsAr } from "@/lib/card-messages";
import { renderBirthdayTemplate } from "@/lib/birthday-cron";
import { parseMode } from "@/lib/loyalty";
import {
  parseBirthdayConfig,
  parseBusinessCategory,
  parseNotificationLang,
} from "@/lib/shop-extras";
import { getSiteUrl } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  query: z.string().trim().max(200).optional(),
  member_id: z.string().uuid().optional(),
  message: z.string().trim().max(240).optional(),
  bonus: z.coerce.number().int().min(0).max(500).optional(),
});

function cardTokenFrom(query: string): string | null {
  const trimmed = query.trim();
  if (!trimmed) return null;
  const slash = trimmed.lastIndexOf("/c/");
  if (slash > -1) return trimmed.slice(slash + 3).split(/[?#\s]/)[0] || null;
  if (/^[A-Za-z0-9_-]{8,}$/.test(trimmed) && !/^\d+$/.test(trimmed)) return trimmed;
  return null;
}

/**
 * Sends a test birthday Wallet message to one member WITHOUT mutating their
 * stamps, points, or `birthday_sent_year`.
 */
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
    .select("id, name, loyalty_mode, card_messages")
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
  };
  const fields = "id, name, phone_last4, card_token";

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
  const mode = parseMode(shop.loyalty_mode) === "points" ? "points" : "stamps";
  const cfg = parseBirthdayConfig(shop.card_messages, mode);
  const notifLang = parseNotificationLang(shop.card_messages);
  const category = parseBusinessCategory(shop.card_messages);
  const bonusAmount =
    parsed.data.bonus !== undefined ? Math.max(0, parsed.data.bonus) : cfg.bonus;

  const bonusText =
    bonusAmount > 0
      ? mode === "points"
        ? notifLang === "ar"
          ? `ضفنالك ${bonusAmount} نقطة هدية`
          : `we added ${bonusAmount} bonus points`
        : notifLang === "ar"
          ? `ضفنالك ${stampsAr(bonusAmount)} هدية`
          : `we added ${bonusAmount} bonus ${bonusAmount === 1 ? "stamp" : "stamps"}`
      : "";

  const template = (parsed.data.message || "").trim() || cfg.message;
  const baseMessage = template
    ? renderBirthdayTemplate(template, {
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
  const cardUrl = member.card_token
    ? `${getSiteUrl().replace(/\/+$/, "")}/c/${encodeURIComponent(member.card_token)}`
    : null;

  const result = await deliverWalletMessage({
    memberId: member.id,
    shopId: shop.id,
    shopName: shop.name || "",
    message,
    idempotencyKey: `bday-test-${member.id}-${Date.now()}`,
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
    member: { name: member.name, phone_last4: member.phone_last4 },
    member_id: member.id,
    message,
  });
}
