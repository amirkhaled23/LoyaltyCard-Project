import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/staff-session";
import { normalizePhone } from "@/lib/phone";
import { getShopSubscription } from "@/lib/billing";

const addMemberSchema = z.object({
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(8).max(30),
});

export async function POST(request: Request) {
  const session = await getStaffSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const parsed = addMemberSchema.safeParse(body);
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
  const { data: existing } = await admin
    .from("members")
    .select("id, name, phone_last4, stamps, last_visit_at")
    .eq("shop_id", session.shopId)
    .eq("phone", normalizedPhone)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ member: existing, existing: true });
  }

  const { data: shop } = await admin
    .from("shops")
    .select("plan_id, subscription_status, trial_ends_at, paid_until, created_at")
    .eq("id", session.shopId)
    .maybeSingle();

  if (shop && getShopSubscription(shop).isExpired) {
    return NextResponse.json(
      {
        error:
          "الاشتراك انتهى — إضافة أعضاء جدد متوقفة مؤقتًا. جدّد الاشتراك من لوحة التحكم",
      },
      { status: 403 }
    );
  }

  const { data: created, error } = await admin
    .from("members")
    .insert({
      shop_id: session.shopId,
      name: parsed.data.name,
      phone: normalizedPhone,
    })
    .select("id, name, phone_last4, stamps, last_visit_at")
    .single();

  if (error || !created) {
    return NextResponse.json(
      { error: "حصلت مشكلة، جرّب تاني" },
      { status: 500 }
    );
  }

  return NextResponse.json({ member: created, existing: false });
}
