import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { generateApplePass, isAppleWalletEnabled } from "@/lib/apple-wallet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`demo-apple-pass:${ip}`, 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  if (!isAppleWalletEnabled()) {
    return NextResponse.json(
      { error: "Apple Wallet is not configured" },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawName = (searchParams.get("name") || "Roast & Co.").trim().slice(0, 60);
  const rawColor = (searchParams.get("color") || "#A8532A").trim();
  const brandColor = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : "#A8532A";
  const rawReward = (searchParams.get("reward") || "Free Coffee").trim().slice(0, 60);
  const targetNum = Number(searchParams.get("target"));
  const target = Number.isFinite(targetNum) ? Math.min(20, Math.max(2, Math.round(targetNum))) : 8;
  const stampsNum = Number(searchParams.get("stamps"));
  const stamps = Number.isFinite(stampsNum) ? Math.min(target, Math.max(0, Math.round(stampsNum))) : Math.max(1, target - 2);

  const safeSlug =
    rawName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32) || "seal-demo";

  try {
    const pkpass = await generateApplePass({
      member: {
        id: "00000000-0000-4000-8000-000000000001",
        shop_id: "00000000-0000-4000-8000-000000000002",
        name: "Demo Guest",
        stamps,
        program: "stamps",
        card_token: "R_KIsgX9t-8QFsxC",
        created_at: new Date().toISOString(),
      },
      shop: {
        id: "00000000-0000-4000-8000-000000000002",
        name: rawName || "Roast & Co.",
        slug: safeSlug,
        brand_color: brandColor,
        wallet_bg_color: brandColor,
        reward_target: target,
        reward_label: rawReward || "Free Coffee",
        loyalty_mode: "stamps",
      },
    });

    return new NextResponse(new Uint8Array(pkpass), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.apple.pkpass",
        "Content-Disposition": `attachment; filename="${safeSlug}-demo.pkpass"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error(
      "[Demo Apple Wallet] Pass generation error:",
      err instanceof Error ? err.message : String(err)
    );
    return NextResponse.json(
      { error: "Could not generate demo pass" },
      { status: 500 }
    );
  }
}
