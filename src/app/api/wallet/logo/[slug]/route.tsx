import { inflateSync } from "zlib";
import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { renderIconPng } from "@/lib/icon-png";
import { walletDesign } from "@/lib/wallet-card";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CANVAS = 660;
const SAFE = 462; // 70% circular safe zone (15% margin on every side)
const FETCH_TIMEOUT_MS = 10_000;

function toHex(r: number, g: number, b: number): string {
  const c = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Parses an 8-bit non-interlaced PNG to inspect dimensions and the 4 corners.
 * Returns circleBg = cardBg if any corner is transparent or corners disagree,
 * or the averaged opaque corner hex when all 4 corners share one solid colour.
 */
function inspectPng(
  buf: Buffer,
  cardBg: string
): { width: number; height: number; circleBg: string } | null {
  if (
    buf.length < 33 ||
    buf[0] !== 0x89 ||
    buf[1] !== 0x50 ||
    buf[2] !== 0x4e ||
    buf[3] !== 0x47
  ) {
    return null;
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  let plte: Buffer | null = null;
  let trns: Buffer | null = null;
  const idats: Buffer[] = [];

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buf.length) break;
    const data = buf.subarray(dataStart, dataEnd);

    if (type === "IHDR" && data.length >= 13) {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === "PLTE") {
      plte = data;
    } else if (type === "tRNS") {
      trns = data;
    } else if (type === "IDAT") {
      idats.push(data);
    } else if (type === "IEND") {
      break;
    }

    offset = dataEnd + 4;
  }

  if (width <= 0 || height <= 0) return null;

  // Fallback to cardBg if we cannot safely inspect pixel corners
  if (bitDepth !== 8 || interlace !== 0 || idats.length === 0) {
    return { width, height, circleBg: cardBg };
  }

  const bppMap: Record<number, number> = {
    0: 1, // grayscale
    2: 3, // RGB
    3: 1, // indexed
    4: 2, // grayscale + alpha
    6: 4, // RGBA
  };
  const bpp = bppMap[colorType];
  if (!bpp) return { width, height, circleBg: cardBg };

  try {
    const inflated = inflateSync(Buffer.concat(idats));
    const stride = width * bpp;
    const rowBytes = stride + 1;
    if (inflated.length < height * rowBytes) {
      return { width, height, circleBg: cardBg };
    }

    const firstRow = Buffer.alloc(stride);
    const lastRow = Buffer.alloc(stride);
    let prev = Buffer.alloc(stride);
    let curr = Buffer.alloc(stride);

    for (let y = 0; y < height; y++) {
      const filter = inflated[y * rowBytes];
      const srcStart = y * rowBytes + 1;

      for (let i = 0; i < stride; i++) {
        const raw = inflated[srcStart + i];
        const left = i >= bpp ? curr[i - bpp] : 0;
        const up = y > 0 ? prev[i] : 0;
        const upLeft = y > 0 && i >= bpp ? prev[i - bpp] : 0;
        let val = raw;
        if (filter === 1) val = (raw + left) & 0xff;
        else if (filter === 2) val = (raw + up) & 0xff;
        else if (filter === 3) val = (raw + ((left + up) >> 1)) & 0xff;
        else if (filter === 4) val = (raw + paeth(left, up, upLeft)) & 0xff;
        curr[i] = val;
      }

      if (y === 0) curr.copy(firstRow);
      if (y === height - 1) curr.copy(lastRow);

      const tmp = prev;
      prev = curr;
      curr = tmp;
    }

    const readPixel = (row: Buffer, x: number): [number, number, number, number] => {
      const i = x * bpp;
      if (colorType === 6) return [row[i], row[i + 1], row[i + 2], row[i + 3]];
      if (colorType === 2) {
        const isTrns =
          trns &&
          trns.length >= 6 &&
          row[i] === trns.readUInt16BE(0) &&
          row[i + 1] === trns.readUInt16BE(2) &&
          row[i + 2] === trns.readUInt16BE(4);
        return [row[i], row[i + 1], row[i + 2], isTrns ? 0 : 255];
      }
      if (colorType === 4) return [row[i], row[i], row[i], row[i + 1]];
      if (colorType === 0) {
        const isTrns = trns && trns.length >= 2 && row[i] === trns.readUInt16BE(0);
        return [row[i], row[i], row[i], isTrns ? 0 : 255];
      }
      if (colorType === 3 && plte) {
        const idx = row[i];
        const pi = idx * 3;
        if (pi + 2 < plte.length) {
          const alpha = trns && idx < trns.length ? trns[idx] : 255;
          return [plte[pi], plte[pi + 1], plte[pi + 2], alpha];
        }
      }
      return [0, 0, 0, 0];
    };

    const corners = [
      readPixel(firstRow, 0),
      readPixel(firstRow, width - 1),
      readPixel(lastRow, 0),
      readPixel(lastRow, width - 1),
    ];

    // Transparent corner -> fill circle with the card's background colour
    if (corners.some((c) => c[3] < 200)) {
      return { width, height, circleBg: cardBg };
    }

    const rVals = corners.map((c) => c[0]);
    const gVals = corners.map((c) => c[1]);
    const bVals = corners.map((c) => c[2]);
    const maxDiff = Math.max(
      Math.max(...rVals) - Math.min(...rVals),
      Math.max(...gVals) - Math.min(...gVals),
      Math.max(...bVals) - Math.min(...bVals)
    );

    if (maxDiff <= 28) {
      const avgR = rVals.reduce((a, b) => a + b, 0) / 4;
      const avgG = gVals.reduce((a, b) => a + b, 0) / 4;
      const avgB = bVals.reduce((a, b) => a + b, 0) / 4;
      return { width, height, circleBg: toHex(avgR, avgG, avgB) };
    }

    return { width, height, circleBg: cardBg };
  } catch {
    return { width, height, circleBg: cardBg };
  }
}

function readJpegDimensions(
  buf: Buffer
): { width: number; height: number } | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (offset < buf.length && buf[offset] === 0xff) offset += 1;
    if (offset >= buf.length) break;
    const marker = buf[offset++];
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
      if (width > 0 && height > 0) return { width, height };
      return null;
    }
    offset += segLen;
  }
  return null;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slug || slug.length > 80) {
    return new NextResponse("Not found", { status: 404 });
  }

  const admin = createAdminClient();
  const { data: shop } = await admin
    .from("shops")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!shop) {
    return new NextResponse("Not found", { status: 404 });
  }

  const design = walletDesign(shop as Record<string, unknown>);
  const cardBg = design.bg;
  const sourceUrl = String(
    (shop as { wallet_logo_url?: string | null }).wallet_logo_url ||
      (shop as { logo_url?: string | null }).logo_url ||
      ""
  ).trim();

  if (!sourceUrl) {
    const png = renderIconPng(512, cardBg, false);
    return new NextResponse(new Uint8Array(png), {
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(png.length),
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
      },
    });
  }

  try {
    const imgRes = await fetch(sourceUrl, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!imgRes.ok) {
      return NextResponse.redirect(sourceUrl, 307);
    }

    const contentType = (imgRes.headers.get("content-type") || "").toLowerCase();
    const buf = Buffer.from(await imgRes.arrayBuffer());

    let natW = 0;
    let natH = 0;
    let circleBg = cardBg;
    let mime = "";

    const pngInfo = inspectPng(buf, cardBg);
    if (pngInfo) {
      natW = pngInfo.width;
      natH = pngInfo.height;
      circleBg = pngInfo.circleBg;
      mime = "image/png";
    } else {
      const jpegDims = readJpegDimensions(buf);
      if (jpegDims) {
        natW = jpegDims.width;
        natH = jpegDims.height;
        circleBg = cardBg;
        mime = "image/jpeg";
      } else if (contentType.includes("svg")) {
        natW = SAFE;
        natH = SAFE;
        circleBg = cardBg;
        mime = "image/svg+xml";
      } else {
        return NextResponse.redirect(sourceUrl, 307);
      }
    }

    const ratio = natW / natH;
    const innerW = ratio >= 1 ? SAFE : Math.max(1, Math.round(SAFE * ratio));
    const innerH = ratio >= 1 ? Math.max(1, Math.round(SAFE / ratio)) : SAFE;
    const dataUrl = `data:${mime};base64,${buf.toString("base64")}`;

    const imageRes = new ImageResponse(
      (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: CANVAS,
            height: CANVAS,
            backgroundColor: circleBg,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={dataUrl}
            alt=""
            width={innerW}
            height={innerH}
            style={{
              width: innerW,
              height: innerH,
              objectFit: "contain",
            }}
          />
        </div>
      ),
      { width: CANVAS, height: CANVAS }
    );

    imageRes.headers.set(
      "Cache-Control",
      "public, max-age=3600, s-maxage=86400"
    );
    return imageRes;
  } catch (err) {
    console.error(
      "[Seal Google Wallet] Logo render fallback:",
      err instanceof Error ? err.message : String(err)
    );
    return NextResponse.redirect(sourceUrl, 307);
  }
}
