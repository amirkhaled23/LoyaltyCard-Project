import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { toWesternDigits } from "@/lib/phone";

async function getOwnerShop() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: shop } = await supabase
    .from("shops")
    .select("id, name, slug, staff_pin_hash")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return shop;
}

export async function GET() {
  const shop = await getOwnerShop();
  if (!shop) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: staff, error } = await admin
    .from("staff")
    .select("id, name, active, created_at, last_seen_at")
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[Stamp] List staff error:", error);
    return NextResponse.json({ error: "Failed to load staff" }, { status: 500 });
  }

  return NextResponse.json({ staff: staff ?? [] });
}

const createStaffSchema = z.object({
  name: z.string().trim().min(2).max(60),
  pin: z.string().trim().min(4).max(12),
});

export async function POST(request: Request) {
  const shop = await getOwnerShop();
  if (!shop) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Name (2+ chars) and PIN (4-12 digits) are required" },
      { status: 400 }
    );
  }

  const normalizedPin = toWesternDigits(parsed.data.pin).replace(/\s+/g, "");
  if (!/^\d{4,12}$/.test(normalizedPin)) {
    return NextResponse.json(
      { error: "PIN must be 4 to 12 digits" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: existingStaff } = await admin
    .from("staff")
    .select("id, pin_hash")
    .eq("shop_id", shop.id);

  for (const st of existingStaff ?? []) {
    if (await bcrypt.compare(normalizedPin, st.pin_hash)) {
      return NextResponse.json(
        { error: "This PIN is already used by another staff member" },
        { status: 409 }
      );
    }
  }

  const pinHash = await bcrypt.hash(normalizedPin, 10);
  const { data: created, error } = await admin
    .from("staff")
    .insert({
      shop_id: shop.id,
      name: parsed.data.name,
      pin_hash: pinHash,
      active: true,
    })
    .select("id, name, active, created_at, last_seen_at")
    .single();

  if (error) {
    console.error("[Stamp] Create staff error:", error);
    return NextResponse.json(
      { error: "Failed to add staff member" },
      { status: 500 }
    );
  }

  return NextResponse.json({ staff: created }, { status: 201 });
}

const updateStaffSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(2).max(60).optional(),
  active: z.boolean().optional(),
  pin: z.string().trim().min(4).max(12).optional(),
});

export async function PATCH(request: Request) {
  const shop = await getOwnerShop();
  if (!shop) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = updateStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const admin = createAdminClient();
  const updates: Record<string, unknown> = {};

  if (typeof parsed.data.name === "string") {
    updates.name = parsed.data.name;
  }
  if (typeof parsed.data.active === "boolean") {
    updates.active = parsed.data.active;
  }
  if (typeof parsed.data.pin === "string") {
    const normalizedPin = toWesternDigits(parsed.data.pin).replace(/\s+/g, "");
    if (!/^\d{4,12}$/.test(normalizedPin)) {
      return NextResponse.json(
        { error: "PIN must be 4 to 12 digits" },
        { status: 400 }
      );
    }

    const { data: existingStaff } = await admin
      .from("staff")
      .select("id, pin_hash")
      .eq("shop_id", shop.id)
      .neq("id", parsed.data.id);

    for (const st of existingStaff ?? []) {
      if (await bcrypt.compare(normalizedPin, st.pin_hash)) {
        return NextResponse.json(
          { error: "This PIN is already used by another staff member" },
          { status: 409 }
        );
      }
    }

    updates.pin_hash = await bcrypt.hash(normalizedPin, 10);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No changes provided" }, { status: 400 });
  }

  const { data: updated, error } = await admin
    .from("staff")
    .update(updates)
    .eq("id", parsed.data.id)
    .eq("shop_id", shop.id)
    .select("id, name, active, created_at, last_seen_at")
    .single();

  if (error || !updated) {
    console.error("[Stamp] Update staff error:", error);
    return NextResponse.json(
      { error: "Failed to update staff member" },
      { status: 500 }
    );
  }

  return NextResponse.json({ staff: updated });
}

export async function DELETE(request: Request) {
  const shop = await getOwnerShop();
  if (!shop) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing staff id" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("staff")
    .delete()
    .eq("id", id)
    .eq("shop_id", shop.id);

  if (error) {
    console.error("[Stamp] Delete staff error:", error);
    return NextResponse.json(
      { error: "Failed to remove staff member" },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
