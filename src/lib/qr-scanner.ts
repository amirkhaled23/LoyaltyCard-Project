/**
 * Browser-safe QR camera and image decoding helpers for the staff counter screen.
 * Handles high-resolution rear camera setup, continuous autofocus, hardware zoom,
 * torch control, multi-pass ROI decoding for jsQR, and resized photo fallback.
 */

export interface CameraZoomRange {
  min: number;
  max: number;
  step: number;
}

export interface CameraTrackConfig {
  track: MediaStreamTrack | null;
  zoomRange: CameraZoomRange | null;
  initialZoom: number;
  torchSupported: boolean;
}

export type JsQrFn = (
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options?: { inversionAttempts?: "dontInvert" | "onlyInvert" | "attemptBoth" | "invertFirst" }
) => { data: string } | null;

interface ExtendedTrackCapabilities extends MediaTrackCapabilities {
  focusMode?: string[];
  zoom?: { min?: number; max?: number; step?: number };
  torch?: boolean;
}

interface ExtendedTrackConstraintSet extends MediaTrackConstraintSet {
  focusMode?: string;
  zoom?: number;
  torch?: boolean;
}

function snapToStep(value: number, range: CameraZoomRange): number {
  const step = range.step > 0 ? range.step : 0.1;
  const snapped = Math.round((value - range.min) / step) * step + range.min;
  return Math.max(range.min, Math.min(range.max, Number(snapped.toFixed(2))));
}

function readCapabilities(track: MediaStreamTrack): ExtendedTrackCapabilities | null {
  try {
    if (typeof track.getCapabilities !== "function") return null;
    return track.getCapabilities() as ExtendedTrackCapabilities;
  } catch {
    return null;
  }
}

/**
 * Open the rear camera at crisp resolution so QR modules stay sharp at counter
 * distance. Falls back progressively for older devices or virtual cameras.
 */
export async function openRearCameraStream(): Promise<MediaStream> {
  const attempts: MediaStreamConstraints[] = [
    {
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1920, min: 1280 },
        height: { ideal: 1080, min: 720 },
        frameRate: { ideal: 30 },
      },
    },
    {
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
    },
    { video: { facingMode: { ideal: "environment" } } },
    { video: true },
  ];

  let lastError: unknown;
  for (const constraints of attempts) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (err) {
      lastError = err;
      // Permission denial will fail identically on every retry.
      if (
        err instanceof DOMException &&
        (err.name === "NotAllowedError" || err.name === "SecurityError")
      ) {
        throw err;
      }
    }
  }
  throw lastError ?? new Error("camera_unavailable");
}

/**
 * Apply continuous autofocus and a modest default zoom (when supported) so
 * wide-angle phone lenses frame a customer's QR comfortably from ~25 cm away.
 */
export async function configureCameraTrack(
  stream: MediaStream
): Promise<CameraTrackConfig> {
  const track = stream.getVideoTracks()[0] ?? null;
  if (!track) {
    return {
      track: null,
      zoomRange: null,
      initialZoom: 1,
      torchSupported: false,
    };
  }

  const caps = readCapabilities(track);
  const advanced: ExtendedTrackConstraintSet[] = [];

  if (Array.isArray(caps?.focusMode) && caps.focusMode.includes("continuous")) {
    advanced.push({ focusMode: "continuous" });
  }

  let zoomRange: CameraZoomRange | null = null;
  let initialZoom = 1;
  if (
    caps?.zoom &&
    typeof caps.zoom.min === "number" &&
    typeof caps.zoom.max === "number" &&
    Number.isFinite(caps.zoom.min) &&
    Number.isFinite(caps.zoom.max) &&
    caps.zoom.max > caps.zoom.min
  ) {
    zoomRange = {
      min: caps.zoom.min,
      max: caps.zoom.max,
      step:
        typeof caps.zoom.step === "number" && caps.zoom.step > 0
          ? caps.zoom.step
          : 0.1,
    };
    if (zoomRange.max >= 1.5 && zoomRange.min <= 1) {
      initialZoom = snapToStep(Math.min(1.6, zoomRange.max), zoomRange);
      advanced.push({ zoom: initialZoom });
    } else {
      initialZoom = zoomRange.min;
    }
  }

  if (advanced.length > 0 && typeof track.applyConstraints === "function") {
    try {
      await track.applyConstraints({
        advanced: advanced as unknown as MediaTrackConstraintSet[],
      });
    } catch {
      // Retry individually so an unsupported zoom never blocks continuous focus.
      for (const entry of advanced) {
        try {
          await track.applyConstraints({
            advanced: [entry as unknown as MediaTrackConstraintSet],
          });
        } catch {
          if (entry.zoom !== undefined) {
            initialZoom = zoomRange ? Math.max(zoomRange.min, Math.min(1, zoomRange.max)) : 1;
          }
        }
      }
    }
  }

  return {
    track,
    zoomRange,
    initialZoom,
    torchSupported: Boolean(caps?.torch),
  };
}

export async function setTrackZoom(
  track: MediaStreamTrack | null,
  value: number
): Promise<boolean> {
  if (!track || typeof track.applyConstraints !== "function") return false;
  try {
    const constraint: ExtendedTrackConstraintSet = { zoom: value };
    await track.applyConstraints({
      advanced: [constraint as unknown as MediaTrackConstraintSet],
    });
    return true;
  } catch {
    return false;
  }
}

export async function setTrackTorch(
  track: MediaStreamTrack | null,
  enabled: boolean
): Promise<boolean> {
  if (!track || typeof track.applyConstraints !== "function") return false;
  try {
    const constraint: ExtendedTrackConstraintSet = { torch: enabled };
    await track.applyConstraints({
      advanced: [constraint as unknown as MediaTrackConstraintSet],
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Multi-pass high-resolution ROI decoding for jsQR.
 * Avoids crushing the full 1080p frame down to 480px:
 * - Pass 0: tight center square (58% of short side) capped at 720px for distance range
 * - Pass 1: wide center square (92% of short side) capped at 720px for close/off-center cards
 * - Pass 2: tight center square with inversionAttempts="attemptBoth" for dark/low-contrast screens
 */
export function decodeVideoFrameWithJsQr(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  jsQrFn: JsQrFn,
  passIndex: number
): string | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (vw <= 0 || vh <= 0) return null;

  const minSide = Math.min(vw, vh);
  const pass = passIndex % 3;
  const roiFraction = pass === 1 ? 0.92 : 0.58;
  const srcSize = Math.max(1, Math.round(minSide * roiFraction));
  const sx = Math.round((vw - srcSize) / 2);
  const sy = Math.round((vh - srcSize) / 2);
  const dstSize = Math.min(720, srcSize);

  if (canvas.width !== dstSize || canvas.height !== dstSize) {
    canvas.width = dstSize;
    canvas.height = dstSize;
  }

  ctx.drawImage(video, sx, sy, srcSize, srcSize, 0, 0, dstSize, dstSize);
  const imageData = ctx.getImageData(0, 0, dstSize, dstSize);
  const result = jsQrFn(imageData.data, dstSize, dstSize, {
    inversionAttempts: pass === 2 ? "attemptBoth" : "dontInvert",
  });
  return result?.data || null;
}

/**
 * Decode a QR from a photo fallback file without spiking memory on multi-MP images.
 * Always revokes the temporary object URL.
 */
export async function decodePhotoFile(file: File): Promise<string | null> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("image_load_failed"));
      el.src = objectUrl;
    });

    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (natW <= 0 || natH <= 0) return null;

    const maxDim = 1200;
    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const drawW = Math.max(1, Math.round(natW * scale));
    const drawH = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;

    canvas.width = drawW;
    canvas.height = drawH;
    ctx.drawImage(img, 0, 0, drawW, drawH);

    // Prefer native BarcodeDetector when available and supporting qr_code.
    const BarcodeDetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (src: HTMLCanvasElement) => Promise<Array<{ rawValue: string }>>;
        };
      }
    ).BarcodeDetector;
    if (BarcodeDetectorCtor) {
      try {
        const detector = new BarcodeDetectorCtor({ formats: ["qr_code"] });
        const codes = await detector.detect(canvas);
        if (codes.length > 0 && codes[0].rawValue) {
          return codes[0].rawValue;
        }
      } catch {
        // Fall through to jsQR.
      }
    }

    const { default: jsQR } = await import("jsqr");

    // 1. Center crop first (sharpest when photographed from a comfortable distance).
    const minSide = Math.min(drawW, drawH);
    const cropSize = Math.max(1, Math.round(minSide * 0.65));
    const cx = Math.round((drawW - cropSize) / 2);
    const cy = Math.round((drawH - cropSize) / 2);
    const cropData = ctx.getImageData(cx, cy, cropSize, cropSize);
    const centerHit = jsQR(cropData.data, cropSize, cropSize, {
      inversionAttempts: "attemptBoth",
    });
    if (centerHit?.data) return centerHit.data;

    // 2. Full resized image fallback.
    const fullData = ctx.getImageData(0, 0, drawW, drawH);
    const fullHit = jsQR(fullData.data, drawW, drawH, {
      inversionAttempts: "attemptBoth",
    });
    return fullHit?.data || null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
