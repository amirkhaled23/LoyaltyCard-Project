import QRCode from "qrcode";

/**
 * A QR as one filled path instead of the library's stroked one: filled modules
 * survive the scaling and crisp-edge snapping that browsers do differently,
 * and the result is the same on a phone as on a desktop.
 */
export function qrSvgFor(
  value: string,
  options?: {
    dark?: string;
    light?: string;
    margin?: number;
    ecc?: "L" | "M" | "Q" | "H";
  }
): string {
  const qr = QRCode.create(value, {
    errorCorrectionLevel: options?.ecc ?? "M",
  });
  const size = qr.modules.size;
  const data = qr.modules.data;
  const margin = options?.margin ?? 0;
  const dim = size + margin * 2;
  const dark = options?.dark ?? "#1C1917";
  const light = options?.light ?? "#FFFFFF";

  let path = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[y * size + x]) {
        path += `M${x + margin} ${y + margin}h1v1h-1z`;
      }
    }
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" ` +
    `shape-rendering="crispEdges">` +
    `<rect width="${dim}" height="${dim}" fill="${light}"/>` +
    `<path fill="${dark}" d="${path}"/></svg>`
  );
}
