import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

/**
 * The wallet card's own colours and strip, saved per shop.
 *
 * Kept out of /api/owner/shop because it is one screen with four fields and its
 * own failure mode: the four columns may not exist in this database yet, and a
 * save must say which one is missing instead of losing the others.
 */
const hex = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "not a colour");

const bodySchema = z.object({
  bg_color: hex.nullable(),
  fg_color: hex.nullable(),
  label_color: hex.nullable(),
  strip_url: z.string().trim().url().max(600).nullable(),
});

function isMissingColumn(error: { code?: string; message?: string }): boolean {
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /column .*(does not exist|schema cache)/i.test(error.message || "")
  );
}

function missingColumnName(error: { message?: string }): string | null {
  const message = error.message || "";
  const quoted = message.match(/'([a-z_]+)' column/i);
  if (quoted) return quoted[1];
  const doubleQuoted = message.match(/column "([a-z_]+)"/i);
  if (doubleQuoted) return doubleQuoted[1];
  return null;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "غير مصرح", code: "unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات غير صالحة", code: "bad_body" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "تأكد من الألوان والصورة", code: "invalid" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("id, owner_id")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!shop) {
    return NextResponse.json({ error: "no_shop" }, { status: 404 });
  }
  if (shop.owner_id && shop.owner_id !== user.id) {
    return NextResponse.json({ error: "not_owner" }, { status: 403 });
  }

  const updates: Record<string, unknown> = {
    wallet_bg_color: parsed.data.bg_color,
    wallet_fg_color: parsed.data.fg_color,
    wallet_label_color: parsed.data.label_color,
    wallet_strip_url: parsed.data.strip_url,
  };

  const missing: string[] = [];
  let error: { code?: string; message?: string } | null = null;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const result = await admin
      .from("shops")
      .update(updates)
      .eq("id", shop.id)
      .select("id")
      .maybeSingle();
    error = result.error;
    if (!error || !isMissingColumn(error)) break;

    const column = missingColumnName(error);
    if (column && column in updates) {
      missing.push(column);
      delete updates[column];
    } else {
      // The error did not name a column we sent: drop them all and let the rest
      // of the row save. The page tells the owner the SQL is pending.
      for (const key of Object.keys(updates)) missing.push(key);
      for (const key of Object.keys(updates)) delete updates[key];
      break;
    }
  }

  if (error) {
    console.error("[wallet design] save failed:", error);
    return NextResponse.json(
      { error: "حصلت مشكلة، جرّب تاني", code: "save_failed" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    saved: {
      bg_color: parsed.data.bg_color,
      fg_color: parsed.data.fg_color,
      label_color: parsed.data.label_color,
      strip_url: parsed.data.strip_url,
    },
    missing_columns: missing,
  });
}
