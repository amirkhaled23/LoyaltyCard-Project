import { NextResponse } from "next/server";
import { isGoogleWalletEnabled } from "@/lib/google-wallet";
import { isAppleWalletEnabled } from "@/lib/apple-wallet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function redirectNoStore(url: string | URL, status = 307): NextResponse {
  const res = NextResponse.redirect(url, status);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

/**
 * Legacy wallet redirect endpoint now routes strictly to Seal's native
 * Apple Wallet (.pkpass) and native Google Wallet Loyalty API endpoints.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 8) {
    return NextResponse.json({ error: "الكارت ده مش موجود" }, { status: 404 });
  }

  const origin = new URL(request.url).origin;
  const platform =
    new URL(request.url).searchParams.get("platform") === "google"
      ? "google"
      : "apple";

  if (platform === "google") {
    if (isGoogleWalletEnabled()) {
      return redirectNoStore(
        `${origin}/api/wallet/google/${encodeURIComponent(token)}`,
        307
      );
    }
    return redirectNoStore(
      `${origin}/c/${encodeURIComponent(token)}?wallet=google-missing`,
      307
    );
  }

  if (isAppleWalletEnabled()) {
    return redirectNoStore(
      `${origin}/api/wallet/apple/${encodeURIComponent(token)}`,
      307
    );
  }
  return redirectNoStore(
    `${origin}/c/${encodeURIComponent(token)}?wallet=apple-missing`,
    307
  );
}
