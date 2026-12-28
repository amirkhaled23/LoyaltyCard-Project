import { contrastRatio } from "@/lib/color";

/**
 * The card's background comes from its own picture.
 *
 * A shop uploads a strip photo; the card takes the photo's dominant tone as its
 * body colour, the way the reference product's cards do. The raw average is
 * mud, so the tone is taken from the most present saturated cluster, then
 * desaturated and deepened until white text clears 9:1 on it.
 *
 * The landing page uses the same rule on its three sample strips, so a shop's
 * card here and the cards on the site belong to the same family.
 */

type Rgb = { r: number; g: number; b: number };

function toHex({ r, g, b }: Rgb): string {
  const part = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

function rgbToHsl({ r, g, b }: Rgb): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return { h, s, l };
}

function hslToRgb(h: number, s: number, l: number): Rgb {
  if (s === 0) {
    const v = l * 255;
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t: number) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return { r: channel(h + 1 / 3) * 255, g: channel(h) * 255, b: channel(h - 1 / 3) * 255 };
}

/** Deep, desaturated version of a photo tone that white text can sit on. */
export function deepCardColor(hue: number, saturation: number): string {
  const s = Math.min(0.4, saturation * 0.6 + 0.14);
  for (let step = 64; step > 10; step -= 1) {
    const l = step / 200;
    const hex = toHex(hslToRgb(hue, s, l));
    if (contrastRatio(hex, "#FFFFFF") >= 9) return hex;
  }
  return "#1C1917";
}

/** The dominant tone of an image, as a card background. */
export function cardColorFromPixels(pixels: Rgb[]): string | null {
  const sample = pixels.filter((_, i) => i % 3 === 0);
  if (sample.length < 12) return null;

  const k = 4;
  const centroids: Rgb[] = [];
  for (let i = 0; i < k; i += 1) {
    centroids.push(sample[Math.floor((sample.length - 1) * (i / (k - 1)))] || sample[0]);
  }

  let groups: Rgb[][] = [];
  for (let pass = 0; pass < 10; pass += 1) {
    groups = Array.from({ length: k }, () => [] as Rgb[]);
    for (const px of sample) {
      let best = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c += 1) {
        const d =
          (px.r - centroids[c].r) ** 2 +
          (px.g - centroids[c].g) ** 2 +
          (px.b - centroids[c].b) ** 2;
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      groups[best].push(px);
    }
    groups.forEach((group, index) => {
      if (!group.length) return;
      centroids[index] = {
        r: group.reduce((sum, p) => sum + p.r, 0) / group.length,
        g: group.reduce((sum, p) => sum + p.g, 0) / group.length,
        b: group.reduce((sum, p) => sum + p.b, 0) / group.length,
      };
    });
  }

  // The tone that owns the picture, ignoring greys: a blue chair or a red seat
  // should beat a white wall even when the wall covers more pixels.
  let best: { hue: number; saturation: number; weight: number } | null = null;
  groups.forEach((group) => {
    if (!group.length) return;
    const share = group.length / sample.length;
    const { h, s, l } = rgbToHsl(centroids[groups.indexOf(group)]);
    if (s < 0.1 || l < 0.08 || l > 0.95) return;
    const weight = share * (0.15 + s);
    if (!best || weight > best.weight) best = { hue: h, saturation: s, weight };
  });

  if (!best) return null;
  return deepCardColor((best as { hue: number }).hue, (best as { saturation: number }).saturation);
}

function pixelsFromImage(img: HTMLImageElement | ImageBitmap): Rgb[] | null {
  const width = 96;
  const sourceWidth = "naturalWidth" in img ? img.naturalWidth : img.width;
  const sourceHeight = "naturalHeight" in img ? img.naturalHeight : img.height;
  if (!sourceWidth || !sourceHeight) return null;
  const height = Math.max(1, Math.round((width * sourceHeight) / sourceWidth));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img as CanvasImageSource, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);
  const pixels: Rgb[] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    pixels.push({ r: data[i], g: data[i + 1], b: data[i + 2] });
  }
  return pixels;
}

/** A strip the owner just picked, before it is uploaded anywhere. */
export async function cardColorFromFile(file: File): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const pixels = pixelsFromImage(bitmap);
    return pixels ? cardColorFromPixels(pixels) : null;
  } catch {
    return null;
  }
}

/** A strip that is already saved on the card. Best effort: a cross-origin
 *  image cannot be read, and then the card keeps the colour it has. */
export async function cardColorFromUrl(url: string): Promise<string | null> {
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const loaded = new Promise<boolean>((resolve) => {
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
    });
    img.src = url;
    if (!(await loaded)) return null;
    const pixels = pixelsFromImage(img);
    return pixels ? cardColorFromPixels(pixels) : null;
  } catch {
    return null;
  }
}
