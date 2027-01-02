import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { generateApplePass, isAppleWalletEnabled } from "@/lib/apple-wallet";
import { cropBandStyle, FULL_STRIP } from "@/lib/wallet-card";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STRIP_W = 750;
const STRIP_H = 288;

const INDUSTRY_STRIP_FILES = {
  cafe: "roast-and-co-strip.jpg",
  salon: "nakhla-salon-strip.jpg",
  restaurant: "zeit-zaatar-strip.jpg",
  bakery: "bakery-retail-strip.jpg",
} as const;

type DemoIndustryKey = keyof typeof INDUSTRY_STRIP_FILES;

function parseIndustryKey(raw: string | null): DemoIndustryKey {
  if (raw === "salon" || raw === "restaurant" || raw === "bakery" || raw === "cafe") {
    return raw;
  }
  return "cafe";
}

function readImageDimensions(
  buf: Buffer
): { width: number; height: number; mime: "image/png" | "image/jpeg" } | null {
  if (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    if (width > 0 && height > 0) return { width, height, mime: "image/png" };
    return null;
  }

  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      while (offset < buf.length && buf[offset] === 0xff) {
        offset += 1;
      }
      if (offset >= buf.length) break;
      const marker = buf[offset];
      offset += 1;

      if (marker === 0xd8 || marker === 0xd9) continue;
      if (offset + 2 > buf.length) break;
      const segLen = buf.readUInt16BE(offset);
      if (segLen < 2 || offset + segLen > buf.length) break;

      const isSof =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isSof && offset + 7 <= buf.length) {
        const height = buf.readUInt16BE(offset + 3);
        const width = buf.readUInt16BE(offset + 5);
        if (width > 0 && height > 0) {
          return { width, height, mime: "image/jpeg" };
        }
        return null;
      }

      offset += segLen;
    }
  }

  return null;
}

async function renderIndustryStripPng(
  industry: DemoIndustryKey,
  brandColor: string
): Promise<Buffer | null> {
  try {
    const filename = INDUSTRY_STRIP_FILES[industry];
    const filePath = path.join(process.cwd(), "public", filename);
    const buf = await readFile(filePath);
    const dims = readImageDimensions(buf);
    const aspect = dims ? dims.width / dims.height : 16 / 9;
    const mime = dims ? dims.mime : "image/jpeg";

    const style = cropBandStyle(FULL_STRIP, aspect, STRIP_W / STRIP_H);
    const pxLeft = Math.round((parseFloat(String(style.left)) / 100) * STRIP_W);
    const pxTop = Math.round((parseFloat(String(style.top)) / 100) * STRIP_H);
    const pxWidth = Math.max(
      1,
      Math.round((parseFloat(String(style.width)) / 100) * STRIP_W)
    );
    const pxHeight = Math.max(
      1,
      Math.round((parseFloat(String(style.height)) / 100) * STRIP_H)
    );

    const dataUrl = `data:${mime};base64,${buf.toString("base64")}`;

    const imageRes = new ImageResponse(
      (
        <div
          style={{
            display: "flex",
            position: "relative",
            width: STRIP_W,
            height: STRIP_H,
            backgroundColor: brandColor,
            overflow: "hidden",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={dataUrl}
            alt=""
            width={pxWidth}
            height={pxHeight}
            style={{
              position: "absolute",
              left: pxLeft,
              top: pxTop,
              width: pxWidth,
              height: pxHeight,
            }}
          />
        </div>
      ),
      { width: STRIP_W, height: STRIP_H }
    );

    const arrayBuf = await imageRes.arrayBuffer();
    const out = Buffer.from(arrayBuf);
    return out.length > 0 ? out : null;
  } catch (err) {
    console.warn(
      "[Demo Apple Wallet] Strip render fallback:",
      err instanceof Error ? err.message : String(err)
    );
    return null;
  }
}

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
  const rawColor = (searchParams.get("color") || "#2D1E18").trim();
  const brandColor = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : "#2D1E18";
  const rawReward = (searchParams.get("reward") || "Free Coffee").trim().slice(0, 60);
  const targetNum = Number(searchParams.get("target"));
  const target = Number.isFinite(targetNum) ? Math.min(20, Math.max(2, Math.round(targetNum))) : 8;
  const stampsNum = Number(searchParams.get("stamps"));
  const stamps = Number.isFinite(stampsNum)
    ? Math.min(target, Math.max(0, Math.round(stampsNum)))
    : Math.max(1, target - 2);
  const industry = parseIndustryKey(searchParams.get("industry"));

  const safeSlug =
    rawName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32) || "seal-demo";

  try {
    const stripPngBuffer = await renderIndustryStripPng(industry, brandColor);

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
      stripPngBuffer,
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
