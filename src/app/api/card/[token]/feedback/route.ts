import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  mergeCardMessages,
  parsePrivateFeedback,
  parseShopGrowth,
  type PrivateFeedbackItem,
} from "@/lib/shop-extras";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const feedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional().default(""),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 6) {
    return NextResponse.json({ error: "Invalid token" }, { status: 400 });
  }

  const ip = getClientIp(request);
  const ipRl = checkRateLimit(`feedback:${ip}`, 10, 60_000);
  if (!ipRl.allowed) {
    return NextResponse.json({ error: "حاول تاني بعد شوية" }, { status: 429 });
  }
  const tokRl = checkRateLimit(`feedback-tok:${token}`, 5, 3_600_000);
  if (!tokRl.allowed) {
    return NextResponse.json({ error: "تم إرسال تقييمك بالفعل، شكرًا لك!" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: member } = await admin
    .from("members")
    .select("id, name, phone, shop_id, shops(id, card_messages)")
    .eq("card_token", token)
    .maybeSingle();

  if (!member) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  const shopRaw = Array.isArray(member.shops) ? member.shops[0] : member.shops;
  const shop = shopRaw as { id?: string; card_messages?: unknown } | null;
  if (!shop?.id) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  const growth = parseShopGrowth(shop.card_messages);
  if (parsed.data.rating >= 4) {
    return NextResponse.json({
      ok: true,
      action: "google_review",
      reviewUrl: growth.googleReviewUrl,
    });
  }

  const existing = parsePrivateFeedback(shop.card_messages);
  const nowMs = Date.now();
  const dedupeWindowMs = 12 * 3_600_000;
  const filtered = existing.filter((item) => {
    if (item.memberId !== member.id) return true;
    const itemMs = new Date(item.createdAt).getTime();
    return !Number.isFinite(itemMs) || nowMs - itemMs > dedupeWindowMs;
  });

  const entry: PrivateFeedbackItem = {
    id: `fb_${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    memberId: member.id,
    memberName: (member.name || "Customer").trim().slice(0, 80),
    ...(member.phone ? { memberPhone: String(member.phone).trim().slice(0, 30) } : {}),
    rating: parsed.data.rating,
    comment: parsed.data.comment.trim().slice(0, 500),
    createdAt: new Date(nowMs).toISOString(),
    resolved: false,
  };

  const nextMessages = mergeCardMessages(shop.card_messages, {
    privateFeedback: [entry, ...filtered].slice(0, 100),
  });

  const { error: updateErr } = await admin
    .from("shops")
    .update({ card_messages: nextMessages })
    .eq("id", shop.id);

  if (updateErr) {
    console.error("[Review Shield] Failed to save private feedback:", updateErr);
    return NextResponse.json({ error: "تعذر حفظ رسالتك، جرّب تاني" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, action: "private_saved" });
}
