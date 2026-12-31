import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { getApplePassTypeId, isAppleWalletEnabled } from "@/lib/apple-wallet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Apple Wallet Web Service Protocol:
 * GET — Return the serial numbers of passes registered to this device that were
 * updated since `passesUpdatedSince`.
 */
export async function GET(
  request: Request,
  context: {
    params: Promise<{
      deviceLibraryIdentifier: string;
      passTypeIdentifier: string;
    }>;
  }
) {
  if (!isAppleWalletEnabled()) {
    return new NextResponse(null, { status: 503 });
  }

  const { deviceLibraryIdentifier, passTypeIdentifier } = await context.params;
  const expectedPassTypeId = getApplePassTypeId();
  if (!expectedPassTypeId || passTypeIdentifier !== expectedPassTypeId) {
    return new NextResponse(null, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const sinceRaw = searchParams.get("passesUpdatedSince");
  let sinceMs = 0;
  if (sinceRaw) {
    const asNum = Number(sinceRaw);
    if (Number.isFinite(asNum) && asNum > 0) {
      sinceMs = asNum;
    } else {
      const parsed = Date.parse(sinceRaw);
      if (Number.isFinite(parsed)) sinceMs = parsed;
    }
  }

  const admin = createAdminClient();
  const { data: regs, error } = await admin
    .from("apple_wallet_registrations")
    .select("serial_number, member_id")
    .eq("device_library_id", deviceLibraryIdentifier)
    .eq("pass_type_id", passTypeIdentifier);

  if (error || !regs || regs.length === 0) {
    return new NextResponse(null, { status: 204 });
  }

  const serials = Array.from(
    new Set(regs.map((r) => String(r.serial_number)).filter(Boolean))
  );
  if (serials.length === 0) {
    return new NextResponse(null, { status: 204 });
  }

  const [{ data: stateRows }, { data: memberRows }] = await Promise.all([
    admin
      .from("apple_wallet_pass_state")
      .select("member_id, pass_updated_at")
      .in("member_id", serials),
    admin
      .from("members")
      .select("id, last_visit_at, created_at")
      .in("id", serials),
  ]);

  const updatedBySerial = new Map<string, number>();
  for (const m of memberRows || []) {
    const raw = m.last_visit_at || m.created_at;
    if (raw) {
      const ms = Date.parse(String(raw));
      if (Number.isFinite(ms)) updatedBySerial.set(String(m.id), ms);
    }
  }
  for (const s of stateRows || []) {
    if (s.pass_updated_at) {
      const ms = Date.parse(String(s.pass_updated_at));
      if (Number.isFinite(ms)) {
        const key = String(s.member_id);
        const prev = updatedBySerial.get(key) || 0;
        if (ms > prev) updatedBySerial.set(key, ms);
      }
    }
  }

  const updatedSerials: string[] = [];
  let maxMs = sinceMs;
  for (const serial of serials) {
    const ts = updatedBySerial.get(serial) || Date.now();
    if (!sinceRaw || ts > sinceMs) {
      updatedSerials.push(serial);
      if (ts > maxMs) maxMs = ts;
    }
  }

  if (updatedSerials.length === 0) {
    return new NextResponse(null, { status: 204 });
  }

  return NextResponse.json(
    {
      lastUpdated: String(maxMs),
      serialNumbers: updatedSerials,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
