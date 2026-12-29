import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  sendPassNotification,
  getPassNotification,
  isPassletConfigured,
} from "@/lib/passlet";
import { detectCardLang } from "@/lib/card-messages";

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

const DEFAULT_LINE = (
  name: string,
  shop: string,
  days: number,
  lang: "en" | "ar"
) =>
  lang === "en"
    ? `Hey ${name}, it's been ${days} days since your last visit at ${shop} — we miss you!`
    : `${name}، بقالك ${days} يوم مجيتش. وحشتنا والله، عدّي علينا`;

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

/** Re-read one notification: delivery is asynchronous, so the owner can look again. */
export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const url = new URL(request.url);
  const notificationId = url.searchParams.get("notification_id");
  const memberId = url.searchParams.get("member_id");
  if (!notificationId || !memberId) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const admin = createAdminClient();
  const { data: member } = await admin
    .from("members")
    .select("id, passlet_pass_id, shops!inner(owner_id)")
    .eq("id", memberId)
    .single();
  const shopRow = member
    ? Array.isArray(member.shops)
      ? member.shops[0]
      : member.shops
    : null;
  if (!member || !member.passlet_pass_id || shopRow?.owner_id !== user.id) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const notification = await getPassNotification(
    String(member.passlet_pass_id),
    notificationId
  );
  return NextResponse.json({ notification });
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
    .select("id, name, reward_label, comeback_message, comeback_days")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) {
    return NextResponse.json({ error: "no_shop" }, { status: 404 });
  }

  // Find the member: by id when one was picked, otherwise by what was typed.
  type Candidate = {
    id: string;
    name: string | null;
    phone_last4: string | null;
    passlet_pass_id: string | null;
    last_visit_at: string | null;
    created_at: string | null;
  };
  const fields =
    "id, name, phone_last4, passlet_pass_id, last_visit_at, created_at";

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
  if (!member.passlet_pass_id) {
    return NextResponse.json(
      { error: "no_pass", member: { name: member.name } },
      { status: 409 }
    );
  }
  if (!isPassletConfigured()) {
    return NextResponse.json({ error: "passlet_not_configured" }, { status: 503 });
  }

  const days =
    parsed.data.days && parsed.data.days > 0
      ? parsed.data.days
      : Number(shop.comeback_days) > 0
      ? Number(shop.comeback_days)
      : 21;
  const cardLang = detectCardLang({
    rewardLabel: shop.reward_label,
    shopName: shop.name,
  });
  const template =
    (parsed.data.message || "").trim() ||
    (shop.comeback_message || "").trim() ||
    DEFAULT_LINE(member.name || "", shop.name || "", days, cardLang);
  const message = render(template, {
    name: member.name || "",
    shop: shop.name || "",
    days,
  });

  const result = await sendPassNotification(
    String(member.passlet_pass_id),
    message,
    `comeback-test-${member.id}-${Date.now()}`
  );

  // A test is a test: it never touches the cooldown, so the owner can press it
  // as often as he likes and the daily run still reaches this member normally.

  // Ask Passlet what actually happened to it. Apple's deviceCount is the
  // difference between "we sent it" and "a phone heard about it".
  let delivery = result.notification || null;
  if (result.ok && delivery?.id) {
    // Delivery is asynchronous: poll a few times rather than report PENDING.
    for (let attempt = 0; attempt < 5; attempt += 1) {
      if (delivery && delivery.status !== "PENDING") break;
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const next = await getPassNotification(
        String(member.passlet_pass_id),
        delivery.id
      );
      if (next) delivery = next;
    }
  }

  const lastVisit = member.last_visit_at || member.created_at;
  const daysAway = lastVisit
    ? Math.floor((Date.now() - new Date(lastVisit).getTime()) / DAY_MS)
    : null;

  return NextResponse.json({
    ok: result.ok,
    status: result.status,
    error: result.errorCode || null,
    // Which token the send used, for diagnosis. Never the value: whether the
    // deployment has it at all, and its last four characters so he can tell
    // which key he pasted.
    token_source: process.env.PASSLET_NOTIFICATIONS_TOKEN ? "dedicated" : "shared",
    platforms: result.platforms || null,
    notification_id: delivery?.id || null,
    notification_status: delivery?.status || null,
    apple: delivery?.apple || null,
    google: delivery?.google || null,
    token_tail: (
      process.env.PASSLET_NOTIFICATIONS_TOKEN ||
      process.env.PASSLET_API_TOKEN ||
      ""
    ).slice(-4),
    passlet_message: result.message || null,
    member: { name: member.name, phone_last4: member.phone_last4 },
    member_id: member.id,
    days_away: daysAway,
    message,
    pass_id_tail: String(member.passlet_pass_id).slice(-6),
  });
}
