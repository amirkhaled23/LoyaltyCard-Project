import { NextResponse } from "next/server";
import {
  generateApplePass,
  isAppleWalletEnabled,
  loadMemberAndShopForApplePass,
} from "@/lib/apple-wallet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function redirectNoStore(url: string): NextResponse {
  const res = NextResponse.redirect(url, 307);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const origin = new URL(request.url).origin;

  if (!token || token.length < 8) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  if (!isAppleWalletEnabled()) {
    return redirectNoStore(
      `${origin}/c/${encodeURIComponent(token)}?wallet=apple-missing`
    );
  }

  try {
    const loaded = await loadMemberAndShopForApplePass({ token });
    if (!loaded) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    const pkpass = await generateApplePass({
      member: loaded.member,
      shop: loaded.shop,
      lastMessage: loaded.lastMessage,
      lastMessageAt: loaded.lastMessageAt,
    });

    const safeSlug = (loaded.shop.slug || "seal")
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 40) || "seal";

    return new NextResponse(new Uint8Array(pkpass), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.apple.pkpass",
        "Content-Disposition": `attachment; filename="${safeSlug}-card.pkpass"`,
        "Cache-Control": "no-store",
        "Last-Modified": new Date(
          loaded.passUpdatedAt || Date.now()
        ).toUTCString(),
      },
    });
  } catch (err) {
    console.error(
      "[Seal Apple Wallet] Pass generation error:",
      err instanceof Error ? err.message : String(err)
    );
    return redirectNoStore(`${origin}/c/${encodeURIComponent(token)}?wallet=error`);
  }
}
