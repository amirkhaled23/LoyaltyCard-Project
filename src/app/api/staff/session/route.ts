import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { createAdminClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  createStaffSessionToken,
  STAFF_COOKIE_NAME,
} from "@/lib/staff-session";
import { toWesternDigits } from "@/lib/phone";

const sessionSchema = z.object({
  slug: z.string().trim().min(2).max(80),
  pin: z.string().trim().min(4).max(12),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const parsed = sessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "كود الموظف غلط" }, { status: 400 });
  }

  const rl = checkRateLimit(
    `staff-pin:${parsed.data.slug ?? "global"}`,
    5,
    10 * 60 * 1000
  );
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "جرّب تاني بعد ١٠ دقايق", locked: true },
      { status: 429 }
    );
  }

  const admin = createAdminClient();
  const normalizedPin = toWesternDigits(parsed.data.pin);
  const rawCode = parsed.data.slug.trim();
  const normalizedSlug = rawCode.toLowerCase().replace(/\s+/g, "-");

  let { data: shop } = await admin
    .from("shops")
    .select("id, slug, staff_pin_hash")
    .eq("slug", normalizedSlug)
    .maybeSingle();

  if (!shop) {
    const { data: byName } = await admin
      .from("shops")
      .select("id, slug, staff_pin_hash")
      .ilike("name", rawCode)
      .limit(1)
      .maybeSingle();
    shop = byName;
  }

  if (shop) {
    // Check per-staff PINs first
    const { data: staffRows } = await admin
      .from("staff")
      .select("id, name, pin_hash, active")
      .eq("shop_id", shop.id)
      .eq("active", true);

    let matchedStaffId: string | undefined;
    let matchedStaffName: string | undefined;
    for (const st of staffRows ?? []) {
      if (await bcrypt.compare(normalizedPin, st.pin_hash)) {
        matchedStaffId = st.id;
        matchedStaffName = st.name;
        await admin
          .from("staff")
          .update({ last_seen_at: new Date().toISOString() })
          .eq("id", st.id);
        break;
      }
    }

    if (
      matchedStaffId ||
      (await bcrypt.compare(normalizedPin, shop.staff_pin_hash))
    ) {
      const token = await createStaffSessionToken(shop.id, matchedStaffId);
      const res = NextResponse.json({
        ok: true,
        slug: shop.slug,
        staffName: matchedStaffName ?? null,
      });
      res.cookies.set(STAFF_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 12 * 60 * 60,
        path: "/",
      });
      return res;
    }
  }

  return NextResponse.json({ error: "بيانات الدخول غير صحيحة" }, { status: 401 });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(STAFF_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return res;
}
