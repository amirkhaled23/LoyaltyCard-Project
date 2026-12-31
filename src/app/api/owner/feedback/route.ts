import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { mergeCardMessages, parsePrivateFeedback } from "@/lib/shop-extras";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchSchema = z.object({
  shopId: z.string().uuid(),
  feedbackId: z.string().trim().min(1).max(60),
  resolved: z.boolean(),
});

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("id, owner_id, card_messages")
    .eq("id", parsed.data.shopId)
    .maybeSingle();

  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }
  if (shop.owner_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const items = parsePrivateFeedback(shop.card_messages);
  let found = false;
  const updated = items.map((item) => {
    if (item.id === parsed.data.feedbackId) {
      found = true;
      return { ...item, resolved: parsed.data.resolved };
    }
    return item;
  });

  if (!found) {
    return NextResponse.json({ error: "Feedback not found" }, { status: 404 });
  }

  const nextMessages = mergeCardMessages(shop.card_messages, {
    privateFeedback: updated,
  });

  const { error: saveErr } = await admin
    .from("shops")
    .update({ card_messages: nextMessages })
    .eq("id", shop.id);

  if (saveErr) {
    return NextResponse.json({ error: "تعذر التحديث" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
