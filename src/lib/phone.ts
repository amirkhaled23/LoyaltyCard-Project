const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const EXTENDED_ARABIC_INDIC = "۰۱۲۳۴۵۶۷۸۹";

export function toWesternDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(EXTENDED_ARABIC_INDIC.indexOf(d)));
}

/**
 * Normalizes a phone number:
 * - Converts Arabic-Indic digits to Western 0-9
 * - Strips spaces, dashes, parentheses, and leading +
 * - Drops leading 0 and prefixes 20 for Egyptian numbers
 * - Rejects anything under 10 digits
 */
export function normalizePhone(raw: string): string | null {
  const western = toWesternDigits(raw);
  const digits = western.replace(/[\s\-()+]/g, "").replace(/\D/g, "");

  if (digits.length < 10 || digits.length > 15) {
    return null;
  }

  if (digits.startsWith("0")) {
    const normalized = `20${digits.slice(1)}`;
    return normalized.length >= 10 ? normalized : null;
  }

  return digits;
}
