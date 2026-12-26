export function sanitizeUrl(raw: string): string {
  // Strip a UTF-8 BOM, control characters and every kind of whitespace.
  return raw
    .replace(/[\uFEFF\u0000-\u0020\u007F\u00A0\u2028\u2029]/g, "")
    .trim();
}

/** Guards printed links: a QR code must never encode a BOM or a stray space. */
export function assertCleanUrl(url: string): void {
  if (/[\uFEFF\s]/.test(url)) {
    throw new Error(`Printed URL contains a BOM or whitespace: ${url}`);
  }
}

export function buildJoinUrl(origin: string, slug: string): string {
  const cleanOrigin = sanitizeUrl(origin).replace(/\/+$/, "");
  const cleanSlug = sanitizeUrl(slug).replace(/^\/+/, "");
  return `${cleanOrigin}/j/${cleanSlug}`;
}
