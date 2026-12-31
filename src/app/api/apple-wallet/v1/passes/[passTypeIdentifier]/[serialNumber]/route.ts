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

  const updatedDate = new Date(loaded.passUpdatedAt || Date.now());
  const ifModifiedSince = request.headers.get("if-modified-since");
  if (ifModifiedSince) {
    const imsMs = Date.parse(ifModifiedSince);
    // HTTP dates have 1-second resolution.
    if (
      Number.isFinite(imsMs) &&
      Math.floor(updatedDate.getTime() / 1000) <= Math.floor(imsMs / 1000)
    ) {
      return new NextResponse(null, { status: 304 });
    }
  }

  try {
    const pkpass = await generateApplePass({
      member: loaded.member,
      shop: loaded.shop,
      lastMessage: loaded.lastMessage,
    });

    return new NextResponse(new Uint8Array(pkpass), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.apple.pkpass",
        "Last-Modified": updatedDate.toUTCString(),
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
