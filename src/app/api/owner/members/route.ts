import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/phone";

const updateMemberSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(8).max(30),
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

  const parsed = updateMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "تأكد من الاسم ورقم الموبايل" }, { status: 400 });
  }

  const normalizedPhone = normalizePhone(parsed.data.phone);
  if (!normalizedPhone) {
    return NextResponse.json(
      { error: "رقم الموبايل لازم يكون ١٠ أرقام على الأقل" },
      { status: 400 }
    );
  }

  const { data: member } = await supabase
    .from("members")
    .select("id, shop_id, shops!inner(owner_id)")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!member) {
    return NextResponse.json({ error: "الزبون ده مش موجود" }, { status: 404 });
  }

  const shop = Array.isArray(member.shops) ? member.shops[0] : member.shops;
  if (!shop || shop.owner_id !== user.id) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: updated, error } = await admin
    .from("members")
    .update({ name: parsed.data.name, phone: normalizedPhone })
    .eq("id", member.id)
    .select("id, name, phone")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "الرقم ده متسجل لزبون تاني في نفس المحل" },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
  }

  return NextResponse.json({ member: updated });
}

const deleteMemberSchema = z.object({
  id: z.string().uuid(),
});

export async function DELETE(request: Request) {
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

  const parsed = deleteMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات ناقصة" }, { status: 400 });
  }

  const { data: member } = await supabase
    .from("members")
    .select("id, shops!inner(owner_id)")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (!member) {
    return NextResponse.json({ error: "الزبون ده مش موجود" }, { status: 404 });
  }

  const shop = Array.isArray(member.shops) ? member.shops[0] : member.shops;
  if (!shop || shop.owner_id !== user.id) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { error } = await admin.from("members").delete().eq("id", member.id);

  if (error) {
    return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
