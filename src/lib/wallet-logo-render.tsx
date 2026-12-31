import { inflateSync } from "node:zlib";
import { ImageResponse } from "next/og";
import { encodeRgbPng } from "./icon-png";

export interface AppleWalletLogoBundle {
  icon1x: Buffer;
  icon2x: Buffer;
  icon3x: Buffer;
  logo1x: Buffer;
  logo2x: Buffer;
  logo3x: Buffer;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = (hex || "").replace("#", "").trim();
  const value = /^[0-9a-fA-F]{6}$/.test(clean) ? clean : "A8532A";
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

/**
 * Converts an 8-bit PNG (RGBA or RGB) into a strict 24-bit opaque RGB PNG
 * (`colorType = 2`) with an explicit `sRGB` chunk so iOS 18/26 SpringBoard and
 * IconServices decode and mask Apple Wallet notification icons cleanly.
 * Returns the original buffer unchanged if decoding fails.
 */
export function convertRgbaPngToOpaqueSrgb(
  pngBuf: Buffer,
  bgHex: string
): Buffer {
  if (
    pngBuf.length < 33 ||
    pngBuf[0] !== 0x89 ||
    pngBuf[1] !== 0x50 ||
    pngBuf[2] !== 0x4e ||
    pngBuf[3] !== 0x47
  ) {
    return pngBuf;
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idats: Buffer[] = [];

  while (offset + 8 <= pngBuf.length) {
    const length = pngBuf.readUInt32BE(offset);
    const type = pngBuf.toString("ascii", offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > pngBuf.length) break;
    const data = pngBuf.subarray(dataStart, dataEnd);

    if (type === "IHDR" && data.length >= 13) {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === "IDAT") {
      idats.push(data);
    } else if (type === "IEND") {
      break;
    }
    offset = dataEnd + 4;
  }

  if (
    width <= 0 ||
    height <= 0 ||
    bitDepth !== 8 ||
    interlace !== 0 ||
    (colorType !== 6 && colorType !== 2) ||
    idats.length === 0
  ) {
    return pngBuf;
  }

  const bpp = colorType === 6 ? 4 : 3;
  try {
    const inflated = inflateSync(Buffer.concat(idats));
    const stride = width * bpp;
    const rowBytes = stride + 1;
    if (inflated.length < height * rowBytes) {
      return pngBuf;
    }

    const [bgR, bgG, bgB] = parseHexRgb(bgHex);
    const rgb = new Uint8Array(width * height * 3);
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

      const rowDstBase = y * width * 3;
      if (colorType === 6) {
        for (let x = 0; x < width; x++) {
          const si = x * 4;
          const di = rowDstBase + x * 3;
          const a = curr[si + 3] / 255;
          rgb[di] = Math.round(curr[si] * a + bgR * (1 - a));
          rgb[di + 1] = Math.round(curr[si + 1] * a + bgG * (1 - a));
          rgb[di + 2] = Math.round(curr[si + 2] * a + bgB * (1 - a));
        }
      } else {
        for (let x = 0; x < width; x++) {
          const si = x * 3;
          const di = rowDstBase + x * 3;
          rgb[di] = curr[si];
          rgb[di + 1] = curr[si + 1];
          rgb[di + 2] = curr[si + 2];
        }
      }

      const tmp = prev;
      prev = curr;
      curr = tmp;
    }

    return encodeRgbPng(width, height, rgb);
  } catch {
    return pngBuf;
  }
}

const DEFAULT_TIMEOUT_MS = 3_500;
const FILL_RATIO = 0.88; // 6% breathing margin so logos look crisp and unclipped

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

function inspectPng(
  buf: Buffer,
  cardBg: string
): { width: number; height: number; bg: string } | null {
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
  if (bitDepth !== 8 || interlace !== 0 || idats.length === 0) {
    return { width, height, bg: cardBg };
  }

  const bppMap: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const bpp = bppMap[colorType];
  if (!bpp) return { width, height, bg: cardBg };

  try {
    const inflated = inflateSync(Buffer.concat(idats));
    const stride = width * bpp;
    const rowBytes = stride + 1;
    if (inflated.length < height * rowBytes) {
      return { width, height, bg: cardBg };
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

    if (corners.some((c) => c[3] < 200)) {
      return { width, height, bg: cardBg };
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
      return { width, height, bg: toHex(avgR, avgG, avgB) };
    }
    return { width, height, bg: cardBg };
  } catch {
    return { width, height, bg: cardBg };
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

async function renderSquarePng(
  size: number,
  dataUrl: string,
  ratio: number,
  bg: string
): Promise<Buffer> {
  const safe = Math.max(1, Math.round(size * FILL_RATIO));
  const innerW = ratio >= 1 ? safe : Math.max(1, Math.round(safe * ratio));
  const innerH = ratio >= 1 ? Math.max(1, Math.round(safe / ratio)) : safe;

  const res = new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: size,
          height: size,
          backgroundColor: bg,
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
    { width: size, height: size }
  );

  const rawPng = Buffer.from(await res.arrayBuffer());
  return convertRgbaPngToOpaqueSrgb(rawPng, bg);
}

/**
 * Fetches a shop's logo once and renders Apple Wallet's exact notification icon
 * sizes (icon.png 29, @2x 58, @3x 87) and pass header logos (50, @2x 100).
 * Returns null on any error so callers fall back cleanly to the generated Seal icon.
 */
export async function renderAppleWalletLogos(params: {
  sourceUrl: string;
  cardBg: string;
  timeoutMs?: number;
}): Promise<AppleWalletLogoBundle | null> {
  const { sourceUrl, cardBg, timeoutMs = DEFAULT_TIMEOUT_MS } = params;
  if (!sourceUrl || !sourceUrl.startsWith("https://")) return null;

  try {
    const imgRes = await fetch(sourceUrl, {
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (!imgRes.ok) return null;

    const contentType = (imgRes.headers.get("content-type") || "").toLowerCase();
    const buf = Buffer.from(await imgRes.arrayBuffer());

    let natW = 1;
    let natH = 1;
    let bg = cardBg;
    let mime = "";

    const pngInfo = inspectPng(buf, cardBg);
    if (pngInfo) {
      natW = pngInfo.width;
      natH = pngInfo.height;
      bg = pngInfo.bg;
      mime = "image/png";
    } else {
      const jpegDims = readJpegDimensions(buf);
      if (jpegDims) {
        natW = jpegDims.width;
        natH = jpegDims.height;
        mime = "image/jpeg";
      } else if (contentType.includes("svg")) {
        mime = "image/svg+xml";
      } else if (contentType.includes("webp")) {
        mime = "image/webp";
      } else {
        return null;
      }
    }

    const ratio = natW / natH;
    const dataUrl = `data:${mime};base64,${buf.toString("base64")}`;

    // Render exact Apple Wallet notification icon dimensions (29 / 58 / 87)
    // and exact pass header logo dimensions (50 / 100 / 150).
    const [icon1x, icon2x, icon3x, logo1x, logo2x, logo3x] = await Promise.all([
      renderSquarePng(29, dataUrl, ratio, bg),
      renderSquarePng(58, dataUrl, ratio, bg),
      renderSquarePng(87, dataUrl, ratio, bg),
      renderSquarePng(50, dataUrl, ratio, bg),
      renderSquarePng(100, dataUrl, ratio, bg),
      renderSquarePng(150, dataUrl, ratio, bg),
    ]);

    return {
      icon1x,
      icon2x,
      icon3x,
      logo1x,
      logo2x,
      logo3x,
    };
  } catch (err) {
    console.warn(
      "[Apple Wallet] Logo render fallback:",
      err instanceof Error ? err.message : String(err)
    );
    return null;
  }
}
