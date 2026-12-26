import { sanitizeUrl } from "./links";

export function getMissingEnvVars(): string[] {
  const required = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "STAFF_SESSION_SECRET",
  ];
  return required.filter((key) => !process.env[key]);
}

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  // A value pasted into a dashboard can arrive with a byte-order mark or stray
  // whitespace on it. Left in place, that BOM ends up inside every QR code and
  // every wallet pass barcode we build from this base URL.
  return sanitizeUrl(raw).replace(/\/+$/, "");
}

export function isWalletConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_WALLET_ISSUER_ID &&
      process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_PRIVATE_KEY
  );
}
