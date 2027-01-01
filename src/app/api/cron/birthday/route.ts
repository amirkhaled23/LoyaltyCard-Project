import { NextResponse } from "next/server";
import { isGoogleWalletEnabled } from "@/lib/google-wallet";
import { isAppleWalletVerified } from "@/lib/apple-wallet";
import { runBirthdayCron } from "@/lib/birthday-cron";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, reason: "cron_secret_missing", sent: 0 },
      { status: 503 }
    );
  }

  const header = request.headers.get("authorization") || "";
  if (header !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!isGoogleWalletEnabled() && !isAppleWalletVerified()) {
    return NextResponse.json({
      ok: false,
      reason: "wallet_not_configured",
      sent: 0,
    });
  }

  const result = await runBirthdayCron(35_000);
  return NextResponse.json(result);
}
