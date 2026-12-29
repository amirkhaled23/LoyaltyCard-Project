"use client";

function toHex(r: number, g: number, b: number): string {
  const c = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

/**
 * Samples the 4 corners of a logo to match the server-side circular Google
 * Wallet logo renderer:
 * - Transparent corners (alpha < 200) -> fill with the card's background colour.
 * - Solid uniform corners (max RGB spread <= 28) -> match the edge colour.
 * - Mixed corners or load/CORS error -> fall back to cardBg.
 */
export async function detectLogoCircleBg(
  source: string | File | null,
  cardBg: string
): Promise<string> {
  if (!source || typeof window === "undefined") return cardBg;

  let objectUrl: string | null = null;
  try {
    const src =
      source instanceof File
        ? (objectUrl = URL.createObjectURL(source))
        : source;

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      if (!(source instanceof File)) el.crossOrigin = "anonymous";
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("load failed"));
      el.src = src;
    });

    const w = Math.min(128, Math.max(2, img.naturalWidth || 64));
    const h = Math.min(128, Math.max(2, img.naturalHeight || 64));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return cardBg;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    const pts: [number, number][] = [
      [0, 0],
      [w - 1, 0],
      [0, h - 1],
      [w - 1, h - 1],
    ];
    const corners = pts.map(([x, y]) => ctx.getImageData(x, y, 1, 1).data);

    // Any transparent corner -> use card background colour
    if (corners.some((c) => c[3] < 200)) return cardBg;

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
      return toHex(avgR, avgG, avgB);
    }

    return cardBg;
  } catch {
    return cardBg;
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
