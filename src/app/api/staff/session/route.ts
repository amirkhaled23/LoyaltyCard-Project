import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { createAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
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

  const ip = getClientIp(request);
  const rl = checkRateLimit(
    `staff-pin:${parsed.data.slug ?? "global"}:${ip}`,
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
    // 1. Check per-staff personal PINs first (gracefully skipped if staff table
    //    is not yet granted to service_role).
    try {
      const { data: staffRows, error: staffErr } = await admin
        .from("staff")
        .select("id, name, pin_hash, active")
        .eq("shop_id", shop.id)
        .eq("active", true);
      if (!staffErr && Array.isArray(staffRows)) {
        for (const st of staffRows) {
          if (st.pin_hash && (await bcrypt.compare(normalizedPin, String(st.pin_hash)))) {
            const staffName = st.name ? String(st.name) : "staff";
            const token = await createStaffSessionToken(shop.id, String(st.id), staffName);
            const res = NextResponse.json({
              ok: true,
              slug: shop.slug,
              staffName,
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
      }
    } catch {
      // Ignore missing staff table/grants and fall back to shared shop PIN.
    }

    // 2. Shared shop PIN fallback.
    if (await bcrypt.compare(normalizedPin, shop.staff_pin_hash)) {
      const token = await createStaffSessionToken(shop.id, undefined, "staff");
      const res = NextResponse.json({
        ok: true,
        slug: shop.slug,
        staffName: "staff",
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
