import { NextResponse } from "next/server";
import {
  generateApplePass,
  getApplePassTypeId,
  isAppleWalletEnabled,
  loadMemberAndShopForApplePass,
  verifyAppleAuthToken,
} from "@/lib/apple-wallet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Apple Wallet Web Service Protocol:
 * GET — Deliver the latest signed .pkpass for a given serialNumber.
 */
export async function GET(
  request: Request,
  context: {
    params: Promise<{
      passTypeIdentifier: string;
      serialNumber: string;
    }>;
  }
) {
  if (!isAppleWalletEnabled()) {
    return new NextResponse(null, { status: 503 });
  }

  const { passTypeIdentifier, serialNumber } = await context.params;
  const expectedPassTypeId = getApplePassTypeId();
  if (!expectedPassTypeId || passTypeIdentifier !== expectedPassTypeId) {
    return new NextResponse(null, { status: 404 });
  }

  if (!verifyAppleAuthToken(serialNumber, request.headers.get("authorization"))) {
    return new NextResponse(null, { status: 401 });
  }

  const loaded = await loadMemberAndShopForApplePass({ memberId: serialNumber });
  if (!loaded) {
    return new NextResponse(null, { status: 404 });
  }

  // Always serve the fresh signed .pkpass: iOS only calls this endpoint when
  // the registrations list reported an update, so skipping the 1s-resolution
  // If-Modified-Since check prevents rapid back-to-back updates from being dropped.
  try {
    const pkpass = await generateApplePass({
      member: loaded.member,
      shop: loaded.shop,
      lastMessage: loaded.lastMessage,
      lastMessageAt: loaded.lastMessageAt,
    });

    return new NextResponse(new Uint8Array(pkpass), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.apple.pkpass",
        "Last-Modified": new Date().toUTCString(),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error(
      "[Apple Wallet] Pass refresh error:",
      err instanceof Error ? err.message : String(err)
    );
    return new NextResponse(null, { status: 500 });
  }
}
