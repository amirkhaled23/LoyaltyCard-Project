import { deflateSync } from "node:zlib";

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([length, typeBuf, data, crc]);
}

function parseHex(hex: string): [number, number, number] {
  const clean = (hex || "").replace("#", "").trim();
  const value = /^[0-9a-fA-F]{6}$/.test(clean) ? clean : "A8532A";
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

export function encodeRgbPng(
  width: number,
  height: number,
  rgbPixels: Uint8Array
): Buffer {
  const rowWidth = width * 3;
  const raw = Buffer.alloc(height * (rowWidth + 1));
  for (let y = 0; y < height; y++) {
    const dstStart = y * (rowWidth + 1);
    raw[dstStart] = 0;
    const srcStart = y * rowWidth;
    raw.set(rgbPixels.subarray(srcStart, srcStart + rowWidth), dstStart + 1);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // truecolour RGB (opaque, no alpha)
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("sRGB", Buffer.from([0])),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/**
 * Draws the shop icon: brand-coloured square with a white stamp ring and dot.
 * Written by hand so the app does not depend on an image service or binary
 * assets that would have to be regenerated for every shop.
 */
export function renderIconPng(
  size: number,
  brandColor: string,
  maskable = false
): Buffer {
  const [r, g, b] = parseHex(brandColor);
  const samples = 3;
  const big = size * samples;
  const cx = big / 2;
  const cy = big / 2;
  const ringOuter = big * (maskable ? 0.3 : 0.4);
  const ringInner = big * (maskable ? 0.235 : 0.315);
  const dot = big * (maskable ? 0.085 : 0.105);
  const perPixel = samples * samples;

  const rgb = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let white = 0;
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const px = x * samples + sx + 0.5;
          const py = y * samples + sy + 0.5;
          const d = Math.hypot(px - cx, py - cy);
          if ((d <= ringOuter && d >= ringInner) || d <= dot) white++;
        }
      }
      const a = white / perPixel;
      const i = (y * size + x) * 3;
      rgb[i] = Math.round(255 * a + r * (1 - a));
      rgb[i + 1] = Math.round(255 * a + g * (1 - a));
      rgb[i + 2] = Math.round(255 * a + b * (1 - a));
    }
  }

  return encodeRgbPng(size, size, rgb);
}
