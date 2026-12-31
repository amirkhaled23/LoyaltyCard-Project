import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { cropBandStyle, walletDesign } from "@/lib/wallet-card";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HERO_W = 1032;
const HERO_H = 336;
const FETCH_TIMEOUT_MS = 10_000;

function readImageDimensions(
  buf: Buffer
): { width: number; height: number; mime: "image/png" | "image/jpeg" } | null {
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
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

  // JPEG signature: FF D8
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

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slug || slug.length > 80) {
    return new NextResponse("Not found", { status: 404 });
  }

  const sp = new URL(request.url).searchParams;
  const reqW = Number(sp.get("w"));
  const reqH = Number(sp.get("h"));
  const targetW = Number.isFinite(reqW) ? Math.max(300, Math.min(HERO_W, Math.round(reqW))) : HERO_W;
  const targetH = Number.isFinite(reqH) ? Math.max(100, Math.min(400, Math.round(reqH))) : HERO_H;

  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select(
      "brand_color, wallet_bg_color, wallet_strip_url, strip_focus_x, strip_focus_y, strip_zoom"
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!shop?.wallet_strip_url) {
    return new NextResponse("Not found", { status: 404 });
  }

  const design = walletDesign(shop);
  if (!design.stripUrl) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const imgRes = await fetch(design.stripUrl, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!imgRes.ok) {
      return NextResponse.redirect(design.stripUrl, 307);
    }
    const buf = Buffer.from(await imgRes.arrayBuffer());
    const dims = readImageDimensions(buf);
    if (!dims) {
      return NextResponse.redirect(design.stripUrl, 307);
    }

    const style = cropBandStyle(
      design.stripCrop,
      dims.width / dims.height,
      targetW / targetH
    );
    const pxLeft = Math.round((parseFloat(String(style.left)) / 100) * targetW);
    const pxTop = Math.round((parseFloat(String(style.top)) / 100) * targetH);
    const pxWidth = Math.max(
      1,
      Math.round((parseFloat(String(style.width)) / 100) * targetW)
    );
    const pxHeight = Math.max(
      1,
      Math.round((parseFloat(String(style.height)) / 100) * targetH)
    );

    const dataUrl = `data:${dims.mime};base64,${buf.toString("base64")}`;

    const imageRes = new ImageResponse(
      (
        <div
          style={{
            display: "flex",
            position: "relative",
            width: targetW,
            height: targetH,
            backgroundColor: design.bg,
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
      { width: targetW, height: targetH }
    );

    imageRes.headers.set(
      "Cache-Control",
      "public, max-age=3600, s-maxage=86400"
    );
    return imageRes;
  } catch (err) {
    console.error(
      "[Seal Google Wallet] Hero render fallback:",
      err instanceof Error ? err.message : String(err)
    );
    return NextResponse.redirect(design.stripUrl, 307);
  }
}
