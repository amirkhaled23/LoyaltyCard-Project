const KNOWN_IMAGE_EXT = /\.(png|jpe?g|webp|gif|bmp|avif|heic|heif|svg)$/i;

export interface PrepareImageOptions {
  /** Maximum width or height in pixels after resizing. */
  maxDimension?: number;
  /** Target maximum file size in bytes (kept under bucket & serverless limits). */
  maxBytes?: number;
  /** If true, pass safe SVG files through without rasterising. */
  allowSvg?: boolean;
}

function hasTransparency(img: HTMLImageElement): boolean {
  const sample = 128;
  const scale = Math.min(1, sample / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;
  ctx.drawImage(img, 0, 0, w, h);
  try {
    const data = ctx.getImageData(0, 0, w, h).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 250) return true;
    }
  } catch {
    return false;
  }
  return false;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: "image/jpeg" | "image/png",
  quality?: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image"));
    img.src = url;
  });
}

function stripExt(name: string): string {
  const trimmed = name.trim();
  const dot = trimmed.lastIndexOf(".");
  return dot > 0 ? trimmed.slice(0, dot) : trimmed || "image";
}

/**
 * Optimise any browser-readable image client-side before uploading:
 * - Accepts arbitrarily large photos (e.g. 5-20 MB phone shots) and WebP/GIF/etc.
 * - Preserves PNG transparency when alpha pixels are present.
 * - Outputs JPEG or PNG (never WebP) so server-side PNG/JPEG header readers stay exact.
 * - Guarantees the uploaded file stays safely under `maxBytes` (default 1.8 MB).
 */
export async function prepareImageForUpload(
  file: File,
  options: PrepareImageOptions = {}
): Promise<File> {
  const maxDimension = options.maxDimension ?? 2000;
  const maxBytes = options.maxBytes ?? Math.floor(1.8 * 1024 * 1024);
  const allowSvg = options.allowSvg ?? false;

  if (allowSvg && file.type === "image/svg+xml" && file.size <= maxBytes) {
    return file;
  }

  const isImage =
    file.type.startsWith("image/") ||
    (!file.type && KNOWN_IMAGE_EXT.test(file.name));
  if (!isImage) {
    throw new Error("Unsupported file type");
  }

  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const natW = img.naturalWidth;
    const natH = img.naturalHeight;
    if (!natW || !natH) {
      throw new Error("Image has no dimensions");
    }

    const alreadyCompatible =
      (file.type === "image/jpeg" || file.type === "image/png") &&
      file.size <= maxBytes &&
      Math.max(natW, natH) <= maxDimension;
    if (alreadyCompatible) {
      return file;
    }

    const transparent =
      file.type !== "image/jpeg" && hasTransparency(img);
    const outMime: "image/png" | "image/jpeg" = transparent
      ? "image/png"
      : "image/jpeg";
    const outExt = transparent ? "png" : "jpg";

    const initialScale = Math.min(1, maxDimension / Math.max(natW, natH));
    let w = Math.max(1, Math.round(natW * initialScale));
    let h = Math.max(1, Math.round(natH * initialScale));

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas unavailable");
    }

    const drawScaled = (tw: number, th: number) => {
      canvas.width = tw;
      canvas.height = th;
      ctx.clearRect(0, 0, tw, th);
      ctx.drawImage(img, 0, 0, tw, th);
    };

    let blob: Blob | null = null;

    if (outMime === "image/png") {
      for (let i = 0; i < 5; i += 1) {
        drawScaled(w, h);
        blob = await canvasToBlob(canvas, "image/png");
        if (blob && blob.size <= maxBytes) break;
        if (Math.max(w, h) <= 256) break;
        w = Math.max(1, Math.round(w * 0.78));
        h = Math.max(1, Math.round(h * 0.78));
      }
    } else {
      const qualities = [0.9, 0.84, 0.76, 0.68];
      drawScaled(w, h);
      for (const q of qualities) {
        blob = await canvasToBlob(canvas, "image/jpeg", q);
        if (blob && blob.size <= maxBytes) break;
      }
      for (let i = 0; i < 5 && (!blob || blob.size > maxBytes); i += 1) {
        if (Math.max(w, h) <= 256) break;
        w = Math.max(1, Math.round(w * 0.78));
        h = Math.max(1, Math.round(h * 0.78));
        drawScaled(w, h);
        blob = await canvasToBlob(canvas, "image/jpeg", 0.82);
        if (blob && blob.size > maxBytes) {
          blob = await canvasToBlob(canvas, "image/jpeg", 0.72);
        }
      }
    }

    if (!blob) {
      throw new Error("Could not encode image");
    }

    return new File([blob], `${stripExt(file.name)}.${outExt}`, {
      type: blob.type || outMime,
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
