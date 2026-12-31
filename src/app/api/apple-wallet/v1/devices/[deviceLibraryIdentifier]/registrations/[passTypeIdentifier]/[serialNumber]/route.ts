import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  getApplePassTypeId,
  isAppleWalletEnabled,
  verifyAppleAuthToken,
} from "@/lib/apple-wallet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Apple Wallet Web Service Protocol:
 * POST   — Register a device to receive push notifications for a pass.
 * DELETE — Unregister a device from receiving push notifications for a pass.
 */
export async function POST(
  request: Request,
  context: {
    params: Promise<{
      deviceLibraryIdentifier: string;
      passTypeIdentifier: string;
      serialNumber: string;
    }>;
  }
) {
  if (!isAppleWalletEnabled()) {
    return new NextResponse(null, { status: 503 });
  }

  const { deviceLibraryIdentifier, passTypeIdentifier, serialNumber } =
    await context.params;
  const expectedPassTypeId = getApplePassTypeId();
  if (!expectedPassTypeId || passTypeIdentifier !== expectedPassTypeId) {
    return new NextResponse(null, { status: 404 });
  }

  if (!verifyAppleAuthToken(serialNumber, request.headers.get("authorization"))) {
    return new NextResponse(null, { status: 401 });
  }

  let pushToken = "";
  try {
    const body = (await request.json()) as { pushToken?: unknown };
    pushToken = typeof body.pushToken === "string" ? body.pushToken.trim() : "";
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (!pushToken) {
    return new NextResponse(null, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: member } = await admin
    .from("members")
    .select("id, shop_id")
    .eq("id", serialNumber)
    .maybeSingle();

  if (!member) {
    return new NextResponse(null, { status: 404 });
  }

  const { data: existing } = await admin
    .from("apple_wallet_registrations")
    .select("id")
    .eq("device_library_id", deviceLibraryIdentifier)
    .eq("pass_type_id", passTypeIdentifier)
    .eq("serial_number", serialNumber)
    .maybeSingle();

  const nowIso = new Date().toISOString();
  const { error } = await admin.from("apple_wallet_registrations").upsert(
    {
      device_library_id: deviceLibraryIdentifier,
      pass_type_id: passTypeIdentifier,
      serial_number: serialNumber,
      push_token: pushToken,
      member_id: member.id,
      shop_id: member.shop_id,
      updated_at: nowIso,
    },
    { onConflict: "device_library_id,pass_type_id,serial_number" }
  );

  if (error) {
    console.error("[Apple Wallet] Registration upsert error:", error.message);
    return new NextResponse(null, { status: 500 });
  }

  return new NextResponse(null, { status: existing ? 200 : 201 });
}

export async function DELETE(
  request: Request,
  context: {
    params: Promise<{
      deviceLibraryIdentifier: string;
      passTypeIdentifier: string;
      serialNumber: string;
    }>;
  }
) {
  if (!isAppleWalletEnabled()) {
    return new NextResponse(null, { status: 503 });
  }

  const { deviceLibraryIdentifier, passTypeIdentifier, serialNumber } =
    await context.params;
  const expectedPassTypeId = getApplePassTypeId();
  if (!expectedPassTypeId || passTypeIdentifier !== expectedPassTypeId) {
    return new NextResponse(null, { status: 404 });
  }

  if (!verifyAppleAuthToken(serialNumber, request.headers.get("authorization"))) {
    return new NextResponse(null, { status: 401 });
  }

  const admin = createAdminClient();
  await admin
    .from("apple_wallet_registrations")
    .delete()
    .eq("device_library_id", deviceLibraryIdentifier)
    .eq("pass_type_id", passTypeIdentifier)
    .eq("serial_number", serialNumber);

  return new NextResponse(null, { status: 200 });
}
