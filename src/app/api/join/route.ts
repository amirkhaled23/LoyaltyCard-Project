import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/phone";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createSaveWalletUrl } from "@/lib/wallet";
import { isWalletConfigured } from "@/lib/env";
import { syncPass } from "@/lib/passlet";
import { getShopSubscription } from "@/lib/billing";
import { recordVisit } from "@/lib/visits";

const joinSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{3,40}$/),
  name: z.string().trim().min(1, "اكتب اسمك").max(80),
  phone: z.string().trim().min(8, "رقم الموبايل مش مظبوط").max(30),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`join:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "حاول تاني بعد شوية" },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const parsed = joinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "تأكد من الاسم ورقم الموبايل" },
      { status: 400 }
    );
  }

  const normalizedPhone = normalizePhone(parsed.data.phone);
  if (!normalizedPhone) {
    return NextResponse.json(
      { error: "رقم الموبايل لازم يكون ١٠ أرقام على الأقل" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: shop, error: shopError } = await admin
    .from("shops")
    .select(
      "id, slug, name, brand_color, logo_url, reward_target, reward_label, plan_id, subscription_status, trial_ends_at, paid_until, created_at"
    )
    .eq("slug", parsed.data.slug)
    .single();

  if (shopError || !shop) {
    return NextResponse.json({ error: "المحل ده مش موجود" }, { status: 404 });
  }

  // Check if member already exists in this shop
  const { data: existingMember } = await admin
    .from("members")
    .select("id, name, stamps, card_token")
    .eq("shop_id", shop.id)
    .eq("phone", normalizedPhone)
    .maybeSingle();

  let member = existingMember;
  const existing = Boolean(existingMember);

  if (!member) {
    const subscription = getShopSubscription(shop);
    if (subscription.isExpired) {
      return NextResponse.json(
        {
          error:
            "الاشتراك انتهى — التسجيل الجديد متوقف مؤقتًا، كلّم صاحب المحل",
        },
        { status: 403 }
      );
    }

    const { data: created, error: createError } = await admin
      .from("members")
      .insert({
        shop_id: shop.id,
        name: parsed.data.name,
        phone: normalizedPhone,
      })
      .select("id, name, stamps, card_token, created_at, passlet_pass_id, passlet_revision")
      .single();

    if (createError || !created) {
      return NextResponse.json(
        { error: "حصلت مشكلة، جرّب تاني" },
        { status: 500 }
      );
    }
    member = created;

    await recordVisit({ shopId: shop.id, memberId: created.id, kind: "join" });

    try {
      await syncPass(created, shop);
    } catch (err) {
      console.error("[Passlet] Join sync failed:", err);
    }
  }

  let saveUrl: string | null = null;
  if (isWalletConfigured()) {
    try {
      saveUrl = await createSaveWalletUrl({
        memberId: member.id,
        memberName: member.name,
        stamps: member.stamps,
        rewardTarget: shop.reward_target,
        rewardLabel: shop.reward_label,
        cardToken: member.card_token,
        shopSlug: shop.slug,
        brandColor: shop.brand_color,
      });
    } catch (err) {
      console.error("[Stamp] Failed to create saveUrl:", err);
    }
  }

  return NextResponse.json({
    cardPath: `/c/${member.card_token}`,
    saveUrl,
    existing,
  });
}
