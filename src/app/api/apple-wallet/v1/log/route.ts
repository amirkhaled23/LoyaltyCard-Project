import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Apple Wallet Web Service Protocol:
 * POST — Receive diagnostic logs from iOS Wallet.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { logs?: unknown };
    if (Array.isArray(body?.logs) && body.logs.length > 0) {
      console.warn(
        "[Apple Wallet Log]",
        body.logs.slice(0, 10).map((entry) => String(entry).slice(0, 500))
      );
    }
  } catch {
    // Always answer 200 per Apple's specification.
  }
  return new NextResponse(null, { status: 200 });
}
