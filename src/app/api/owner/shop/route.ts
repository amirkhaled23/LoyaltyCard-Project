import { NextResponse, after } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { createLoyaltyClass } from "@/lib/wallet";
import { ensureLoyaltyClass } from "@/lib/google-wallet";
import {
  isAppleWalletEnabled,
  notifyAppleWalletShop,
} from "@/lib/apple-wallet";
import { toWesternDigits } from "@/lib/phone";
import { parseMode } from "@/lib/loyalty";
import { mergeCardMessages } from "@/lib/shop-extras";

const createShopSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,40}$/),
  brand_color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#A8532A"),
  logo_url: z.string().trim().url().optional().or(z.literal("")),
  reward_target: z.coerce.number().int().min(2).max(20).default(8),
  reward_label: z.string().trim().min(2).max(80).default("Your reward"),
  staff_pin: z.string().trim().min(4).max(12),
});

export async function POST(request: Request) {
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

  const parsed = createShopSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "تأكد من صحة البيانات" },
      { status: 400 }
    );
  }

  const pinHash = await bcrypt.hash(
    toWesternDigits(parsed.data.staff_pin),
    10
  );

  const admin = createAdminClient();
  const { data: shop, error } = await admin
    .from("shops")
    .insert({
      owner_id: user.id,
      name: parsed.data.name,
      slug: parsed.data.slug,
      brand_color: parsed.data.brand_color,
      logo_url: parsed.data.logo_url || null,
      reward_target: parsed.data.reward_target,
      reward_label: parsed.data.reward_label,
      staff_pin_hash: pinHash,
    })
    .select("id, slug, name, logo_url, brand_color")
    .single();

  if (error) {
    console.error("[Stamp] Create shop error:", error);
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "اللينك ده مستخدم قبل كده، اختار غيره" },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "حصلت مشكلة" }, { status: 500 });
  }

  const classId = await createLoyaltyClass({
    slug: shop.slug,
    name: shop.name,
    logo_url: shop.logo_url,
    brand_color: shop.brand_color,
  });

  if (classId) {
    await admin
      .from("shops")
      .update({
        google_issuer_id: process.env.GOOGLE_WALLET_ISSUER_ID,
        wallet_class_suffix: `shop_${shop.slug.replace(/-/g, "_")}`,
      })
      .eq("id", shop.id);
  }

  return NextResponse.json({ shop });
}

/** PostgREST and Postgres both say a column is missing, in their own words. */
function isMissingColumn(error: { code?: string; message?: string }): boolean {
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /column .*(does not exist|schema cache)/i.test(error.message || "")
  );
}

/** The column an error names, or null when it does not name one. */
function missingColumnName(error: {
  code?: string;
  message?: string;
}): string | null {
  const message = error.message || "";
  // PGRST204: Could not find the 'latitude' column of 'shops' in the schema cache
  const quoted = message.match(/'([a-z_]+)' column/i);
  if (quoted) return quoted[1];
  // 42703: column "latitude" of relation "shops" does not exist
  const named = message.match(/column ["']?([a-z_]+)["']?/i);
  if (named) return named[1];
  return null;
}

const updateShopSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(2).max(80).optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,40}$/)
    .optional(),
  brand_color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  logo_url: z.string().trim().url().optional().or(z.literal("")),
  reward_target: z.coerce.number().int().min(2).max(20).optional(),
  reward_label: z.string().trim().min(2).max(80).optional(),
  location_message: z.string().trim().max(200).optional().or(z.literal("")),
  hours: z.string().trim().max(200).optional().or(z.literal("")),
  staff_pin: z.string().trim().min(4).max(12).optional().or(z.literal("")),
  reward_tiers: z
    .array(
      z.object({
        at: z.coerce.number().int().min(1).max(999),
        label: z.string().trim().max(60),
        icon: z.string().trim().max(24).optional(),
      })
    )
    .max(6)
    .optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  radius_meters: z.coerce.number().int().min(50).max(20000).nullable().optional(),
  comeback_enabled: z.boolean().optional(),
  comeback_days: z.coerce.number().int().min(7).max(120).optional(),
  comeback_message: z.string().trim().max(300).optional().or(z.literal("")),
  stamp_shape: z.string().trim().max(24).optional(),
  logo_shape: z.enum(["square", "rounded", "circle"]).optional(),
  loyalty_mode: z.enum(["stamps", "points", "both"]).optional(),
  egp_per_point: z.coerce.number().min(1).max(10000).optional(),
  points_target: z.coerce.number().int().min(10).max(1000000).optional(),
  growth: z
    .object({
      googleReviewUrl: z.string().trim().max(300).optional().or(z.literal("")),
      shopPhone: z.string().trim().max(24).optional().or(z.literal("")),
      instagramUrl: z.string().trim().max(300).optional().or(z.literal("")),
      menuUrl: z.string().trim().max(300).optional().or(z.literal("")),
      referralEnabled: z.boolean().optional(),
      referralBonus: z.coerce.number().int().min(1).max(500).optional(),
      nearbyMessage: z.string().trim().max(140).optional().or(z.literal("")),
    })
    .optional(),
  happyHour: z
    .object({
      enabled: z.boolean().optional(),
      startHour: z.coerce.number().int().min(0).max(23).optional(),
      endHour: z.coerce.number().int().min(0).max(23).optional(),
    })
    .optional(),
  notificationLang: z.enum(["ar", "en"]).optional(),
  businessCategory: z
    .enum([
      "general",
      "cafe",
      "restaurant",
      "barber",
      "salon",
      "car_wash",
      "bakery",
      "gym",
    ])
    .optional(),
  branches: z
    .array(
      z.object({
        id: z.string().max(40).optional(),
        name: z.string().trim().max(60),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        radiusMeters: z.coerce.number().int().min(50).max(1000).optional(),
        nearbyMessage: z.string().trim().max(140).optional().or(z.literal("")),
      })
    )
    .max(10)
    .optional(),
  antiFraud: z
    .object({
      enabled: z.boolean().optional(),
      maxPerDay: z.coerce.number().int().min(0).max(20).optional(),
      cooldownMinutes: z.coerce.number().int().min(0).max(1440).optional(),
    })
    .optional(),
  birthday: z
    .object({
      enabled: z.boolean().optional(),
      message: z.string().trim().max(240).optional().or(z.literal("")),
      bonus: z.coerce.number().int().min(0).max(500).optional(),
    })
    .optional(),
  vip: z
    .object({
      enabled: z.boolean().optional(),
      silverAt: z.coerce.number().int().min(1).max(100000).optional(),
      goldAt: z.coerce.number().int().min(2).max(1000000).optional(),
      silverPerk: z.string().trim().max(100).optional().or(z.literal("")),
      goldPerk: z.string().trim().max(100).optional().or(z.literal("")),
    })
    .optional(),
  reviewShield: z
    .object({
      enabled: z.boolean().optional(),
    })
    .optional(),
  roiAvgCheckEgp: z.coerce.number().min(10).max(50000).optional(),
  spinWheel: z
    .object({
      enabled: z.boolean().optional(),
      slices: z
        .array(
          z.object({
            id: z.string().max(32).optional(),
            label: z.string().trim().max(60),
            type: z.enum(["bonus", "perk", "none"]),
            amount: z.coerce.number().int().min(0).max(200).optional(),
            color: z.string().max(16).optional(),
          })
        )
        .max(8)
        .optional(),
    })
    .optional(),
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

  const parsed = updateShopSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "تأكد من صحة البيانات" }, { status: 400 });
  }

  // Read the mode before it is overwritten: the passes below are redrawn in the
  // unit the shop ends this request on. Each optional column on its own query,
  // so a database that has not been migrated still reads the mode.
  const adminReader = createAdminClient();
  const { data: before } = await adminReader
    .from("shops")
    .select("loyalty_mode")
    .eq("id", parsed.data.id)
    .maybeSingle();
  const previousMode = parseMode(before?.loyalty_mode) === "points" ? "points" : "stamps";
  const nextMode =
    parsed.data.loyalty_mode === "points" || parsed.data.loyalty_mode === "stamps"
      ? parsed.data.loyalty_mode
      : previousMode;

  const updates: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) {
    updates.name = parsed.data.name;
  }
  if (parsed.data.brand_color !== undefined) {
    updates.brand_color = parsed.data.brand_color;
  }
  if (parsed.data.logo_url !== undefined) {
    updates.logo_url = parsed.data.logo_url || null;
  }
  if (parsed.data.reward_target !== undefined) {
    updates.reward_target = parsed.data.reward_target;
  }
  if (parsed.data.reward_label !== undefined) {
    updates.reward_label = parsed.data.reward_label;
  }

  // Only when the caller sends it: the same form is used on Programs and
  // Messages, and a save from there must not wipe the address or hours.
  if (parsed.data.location_message !== undefined) {
    updates.location_message = parsed.data.location_message.trim() || null;
  }
  if (parsed.data.hours !== undefined) {
    updates.hours = parsed.data.hours.trim() || null;
  }

  if (parsed.data.slug) {
    updates.slug = parsed.data.slug;
  }

  if (parsed.data.staff_pin) {
    updates.staff_pin_hash = await bcrypt.hash(
      toWesternDigits(parsed.data.staff_pin),
      10
    );
  }

  if (parsed.data.reward_tiers !== undefined) {
    updates.reward_tiers = parsed.data.reward_tiers;
  }
  if (parsed.data.latitude !== undefined) {
    updates.latitude = parsed.data.latitude;
  }
  if (parsed.data.longitude !== undefined) {
    updates.longitude = parsed.data.longitude;
  }
  if (parsed.data.radius_meters !== undefined) {
    updates.radius_meters = parsed.data.radius_meters;
  }
  if (parsed.data.comeback_enabled !== undefined) {
    updates.comeback_enabled = parsed.data.comeback_enabled;
  }
  if (parsed.data.comeback_days !== undefined) {
    updates.comeback_days = parsed.data.comeback_days;
  }
  if (parsed.data.comeback_message !== undefined) {
    updates.comeback_message = parsed.data.comeback_message.trim() || null;
  }
  if (parsed.data.stamp_shape !== undefined) {
    updates.stamp_shape = parsed.data.stamp_shape;
  }
  if (parsed.data.logo_shape !== undefined) {
    updates.logo_shape = parsed.data.logo_shape;
  }
  if (parsed.data.loyalty_mode !== undefined) {
    updates.loyalty_mode = parsed.data.loyalty_mode;
  }
  if (parsed.data.egp_per_point !== undefined) {
    updates.egp_per_point = parsed.data.egp_per_point;
  }
  if (parsed.data.points_target !== undefined) {
    updates.points_target = parsed.data.points_target;
  }
  if (parsed.data.roiAvgCheckEgp !== undefined) {
    updates.stamp_value_egp = Math.round(parsed.data.roiAvgCheckEgp);
  }

  let normalizedBranches:
    | Array<{
        id: string;
        name: string;
        latitude: number;
        longitude: number;
        radiusMeters: number;
        nearbyMessage?: string;
      }>
    | undefined;
  if (parsed.data.branches !== undefined) {
    normalizedBranches = parsed.data.branches
      .filter((b) => !(b.latitude === 0 && b.longitude === 0))
      .slice(0, 10)
      .map((b, i) => ({
        id: (b.id || `b_${i + 1}`).trim().slice(0, 40) || `b_${i + 1}`,
        name: b.name.trim() || `Branch ${i + 1}`,
        latitude: b.latitude,
        longitude: b.longitude,
        radiusMeters: Math.max(50, Math.min(1000, Math.round(b.radiusMeters ?? 150))),
        ...(b.nearbyMessage?.trim()
          ? { nearbyMessage: b.nearbyMessage.trim().slice(0, 140) }
          : {}),
      }));
    if (normalizedBranches.length > 0) {
      updates.latitude = normalizedBranches[0].latitude;
      updates.longitude = normalizedBranches[0].longitude;
      updates.radius_meters = normalizedBranches[0].radiusMeters;
    } else {
      updates.latitude = null;
      updates.longitude = null;
    }
  }

  let mergedCardMessages: Record<string, unknown> | undefined;
  if (
    parsed.data.growth ||
    parsed.data.happyHour ||
    parsed.data.notificationLang ||
    parsed.data.businessCategory ||
    normalizedBranches !== undefined ||
    parsed.data.antiFraud ||
    parsed.data.birthday ||
    parsed.data.vip ||
    parsed.data.reviewShield ||
    parsed.data.roiAvgCheckEgp !== undefined ||
    parsed.data.spinWheel
  ) {
    const { data: existingExtras } = await adminReader
      .from("shops")
      .select("card_messages")
      .eq("id", parsed.data.id)
      .maybeSingle();
    mergedCardMessages = mergeCardMessages(
      existingExtras?.card_messages,
      {
        growth: parsed.data.growth,
        happyHour: parsed.data.happyHour,
        notificationLang: parsed.data.notificationLang,
        businessCategory: parsed.data.businessCategory,
        branches: normalizedBranches,
        antiFraud: parsed.data.antiFraud,
        birthday: parsed.data.birthday,
        vip: parsed.data.vip,
        reviewShield: parsed.data.reviewShield,
        roiAvgCheckEgp: parsed.data.roiAvgCheckEgp,
        spinWheel: parsed.data.spinWheel
          ? {
              enabled: parsed.data.spinWheel.enabled,
              slices: parsed.data.spinWheel.slices?.map((s, i) => ({
                id: s.id || `s_${i + 1}`,
                label: s.label,
                type: s.type,
                amount: s.amount ?? 0,
                color: s.color,
              })),
            }
          : undefined,
      },
      nextMode
    );
    updates.card_messages = mergedCardMessages;
  }

  // A filter that matches no row still answers "ok" from PostgREST, so a save
  // can look successful and change nothing. Check the shop is this account's
  // first, say so plainly when it is not, then write through the admin client
  // and require the row back: the owner sees the truth either way.
  const writer = createAdminClient();
  const { data: owned, error: ownedError } = await writer
    .from("shops")
    .select("id, owner_id")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (ownedError) {
    console.error("[Stamp] Shop ownership check failed:", ownedError);
    return NextResponse.json(
      { error: "حصلت مشكلة", code: "lookup_failed" },
      { status: 500 }
    );
  }
  if (!owned) {
    return NextResponse.json(
      { error: "المحل ده مش موجود. اعمل تحديث للصفحة.", code: "shop_missing" },
      { status: 404 }
    );
  }
  if (owned.owner_id && owned.owner_id !== user.id) {
    return NextResponse.json(
      {
        error:
          "المحل ده مربوط بحساب تاني، فالإعدادات مش بتتحفظ. سجل الدخول بالحساب اللي عمل المحل.",
        code: "not_owner",
      },
      { status: 403 }
    );
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({
      ok: true,
      migration_pending: false,
      missing_columns: [],
    });
  }

  let { data: savedRows, error } = await writer
    .from("shops")
    .update(updates)
    .eq("id", parsed.data.id)
    .select("id");

  // The ladder and the money line need two columns that this shop's database
  // may not have yet. PostgREST reports a missing column as 42703 when it comes
  // from the database and as PGRST204 when the schema cache has not seen it.
  // Everything else still saves.
  let migrationPending = false;
  // Which columns this database does not have, so the owner is told what is
  // actually missing instead of a blanket warning.
  const missingColumns: string[] = [];
  // A column this database has not been given yet must not take the rest of the
  // save down with it. Drop only the column the error names, retry, and repeat:
  // the ladder and the money line used to be dropped together, which meant a
  // shop missing one new column silently lost its ladder too.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (!error || !isMissingColumn(error)) break;
    migrationPending = true;
    const column = missingColumnName(error);
    if (column && column in updates) {
      missingColumns.push(column);
      delete updates[column];
    } else {
      missingColumns.push("unknown");
      // The message did not name a column we sent: fall back to the known ones.
      delete updates.reward_tiers;
      delete updates.latitude;
      delete updates.longitude;
      delete updates.radius_meters;
      delete updates.comeback_enabled;
      delete updates.comeback_days;
      delete updates.comeback_message;
      delete updates.stamp_shape;
      delete updates.logo_shape;
      delete updates.loyalty_mode;
      delete updates.egp_per_point;
      delete updates.points_target;
      delete updates.stamp_value_egp;
    }
    ({ data: savedRows, error } = await writer
      .from("shops")
      .update(updates)
      .eq("id", parsed.data.id)
      .select("id"));
  }

  // The row has to come back. Anything else is a save that did not happen, and
  // the owner hears that instead of a green tick.
  if (!error && (!savedRows || savedRows.length === 0)) {
    return NextResponse.json(
      { error: "الإعدادات ما اتسجلتش. جرب تاني.", code: "no_row" },
      { status: 500 }
    );
  }

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "كود المحل ده مستخدم بالفعل، اختار غيره", code: "slug_taken" },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "حصلت مشكلة" }, { status: 500 });
  }

  const admin = createAdminClient();

  // Refresh the native Google Wallet class in the background when links,
  // location, or branding may have changed.
  after(async () => {
    try {
      const { data: freshShop } = await admin
        .from("shops")
        .select("*")
        .eq("id", parsed.data.id)
        .maybeSingle();
      if (freshShop) {
        await ensureLoyaltyClass({
          id: String(freshShop.id),
          name: String(freshShop.name),
          slug: String(freshShop.slug),
          brand_color: freshShop.brand_color ? String(freshShop.brand_color) : null,
          logo_url: freshShop.logo_url ? String(freshShop.logo_url) : null,
          wallet_logo_url: freshShop.wallet_logo_url
            ? String(freshShop.wallet_logo_url)
            : null,
          wallet_bg_color: freshShop.wallet_bg_color
            ? String(freshShop.wallet_bg_color)
            : null,
          wallet_strip_url: freshShop.wallet_strip_url
            ? String(freshShop.wallet_strip_url)
            : null,
          strip_focus_x:
            freshShop.strip_focus_x != null ? Number(freshShop.strip_focus_x) : null,
          strip_focus_y:
            freshShop.strip_focus_y != null ? Number(freshShop.strip_focus_y) : null,
          strip_zoom:
            freshShop.strip_zoom != null ? Number(freshShop.strip_zoom) : null,
          reward_target: Number(freshShop.reward_target ?? 8) || 8,
          reward_label: String(freshShop.reward_label ?? ""),
          reward_tiers: freshShop.reward_tiers,
          loyalty_mode: freshShop.loyalty_mode
            ? String(freshShop.loyalty_mode)
            : null,
          points_target:
            freshShop.points_target != null ? Number(freshShop.points_target) : null,
          latitude:
            freshShop.latitude != null ? Number(freshShop.latitude) : null,
          longitude:
            freshShop.longitude != null ? Number(freshShop.longitude) : null,
          card_messages: freshShop.card_messages,
        });
      }
    } catch (err) {
      console.error("[Google Wallet] Class refresh after shop save failed:", err);
    }
  });

  if (isAppleWalletEnabled()) {
    after(() => notifyAppleWalletShop(parsed.data.id).catch(() => {}));
  }

  return NextResponse.json({
    ok: true,
    migration_pending: migrationPending,
    missing_columns: missingColumns,
  });
}

const deleteShopSchema = z.object({
  id: z.string().uuid(),
  confirmName: z.string().trim().min(1),
});

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = deleteShopSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Shop confirmation is required" },
      { status: 400 }
    );
  }

  const { data: shop } = await supabase
    .from("shops")
    .select("id, name, owner_id")
    .eq("id", parsed.data.id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  if (parsed.data.confirmName.trim() !== shop.name.trim()) {
    return NextResponse.json(
      { error: "Confirmation name does not match shop name" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("shops")
    .delete()
    .eq("id", shop.id)
    .eq("owner_id", user.id);

  if (error) {
    console.error("[Stamp] Delete shop error:", error);
    return NextResponse.json(
      { error: "Failed to delete shop" },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
