import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  ensureLoyaltyClass,
  isGoogleWalletEnabled,
} from "@/lib/google-wallet";
import {
  isAppleWalletEnabled,
  notifyAppleWalletShop,
} from "@/lib/apple-wallet";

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
  wallet_logo_url: z.string().trim().url().max(600).nullable().optional(),
  // Where the strip sits inside its frame. Optional: an older page sends none,
  // and the shop keeps whatever it has.
  // The window can be bigger than the picture (a shop showing a whole picture
  // whose shape is not the card's), so these are not clamped to 0-100. The
  // small end still accepts the old zoom values so nothing else breaks.
  strip_focus_x: z.coerce.number().min(-1000).max(1000).optional(),
  strip_focus_y: z.coerce.number().min(-1000).max(1000).optional(),
  strip_zoom: z.coerce.number().min(0.4).max(1000).optional(),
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

  // Only sent when the page has framing to store, so a shop on an unmigrated
  // database does not get three missing columns reported for nothing.
  if (parsed.data.wallet_logo_url !== undefined) {
    updates.wallet_logo_url = parsed.data.wallet_logo_url;
  }
  if (parsed.data.strip_focus_x !== undefined) {
    updates.strip_focus_x = parsed.data.strip_focus_x;
  }
  if (parsed.data.strip_focus_y !== undefined) {
    updates.strip_focus_y = parsed.data.strip_focus_y;
  }
  if (parsed.data.strip_zoom !== undefined) {
    updates.strip_zoom = parsed.data.strip_zoom;
  }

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

  if (isGoogleWalletEnabled()) {
    const shopId = shop.id;
    after(async () => {
      try {
        const { data: fullShop } = await admin
          .from("shops")
          .select("*")
          .eq("id", shopId)
          .maybeSingle();
        if (fullShop) {
          await ensureLoyaltyClass(fullShop as Parameters<typeof ensureLoyaltyClass>[0]);
        }
      } catch (err) {
        console.error(
          "[Seal Google Wallet] Class sync after design save failed:",
          err instanceof Error ? err.message : String(err)
        );
      }
    });
  }

  if (isAppleWalletEnabled()) {
    const shopId = shop.id;
    after(() => notifyAppleWalletShop(shopId).catch(() => {}));
  }

  return NextResponse.json({
    ok: true,
    saved: {
      bg_color: parsed.data.bg_color,
      fg_color: parsed.data.fg_color,
      label_color: parsed.data.label_color,
      strip_url: parsed.data.strip_url,
      ...(parsed.data.wallet_logo_url !== undefined
        ? { wallet_logo_url: parsed.data.wallet_logo_url }
        : {}),
    },
    missing_columns: missing,
  });
}
