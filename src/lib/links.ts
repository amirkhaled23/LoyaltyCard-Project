export function sanitizeUrl(raw: string): string {
  return raw.replace(/[\uFEFF\u0000-\u001F\u007F]/g, "").trim();
}

export function buildJoinUrl(origin: string, slug: string): string {
  const cleanOrigin = sanitizeUrl(origin).replace(/\/+$/, "");
  const cleanSlug = sanitizeUrl(slug).replace(/^\/+/, "");
  return `${cleanOrigin}/j/${cleanSlug}`;
}
