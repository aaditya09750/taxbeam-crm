export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/**
 * Strips non-phone characters in real time so letters cannot enter tel inputs.
 * Allows an optional leading '+' followed by digits, spaces, or hyphens (up to 15 digits).
 */
export function sanitizePhoneInput(raw: string): string {
  const trimmedStart = raw.replace(/^\s+/, "");
  const hasLeadingPlus = trimmedStart.startsWith("+");
  const cleanedBody = trimmedStart
    .replace(hasLeadingPlus ? /^\+/ : /^/, "")
    .replace(/[^\d\s-]/g, "")
    .replace(/\s{2,}/g, " ");

  let digitCount = 0;
  let limited = "";
  for (const ch of cleanedBody) {
    if (/\d/.test(ch)) {
      if (digitCount >= 15) continue;
      digitCount += 1;
    }
    limited += ch;
  }

  return `${hasLeadingPlus ? "+" : ""}${limited}`.slice(0, 20);
}

/**
 * Counts numeric digits inside a formatted phone string.
 */
export function countPhoneDigits(raw: string): number {
  return raw.replace(/\D/g, "").length;
}

/**
 * Validates that a phone string contains only allowed phone characters and 10–15 digits.
 */
export function isValidPhoneNumber(raw: string): boolean {
  const trimmed = raw.trim();
  if (!/^\+?[\d\s-]+$/.test(trimmed)) return false;
  const digits = countPhoneDigits(trimmed);
  return digits >= 10 && digits <= 15;
}

/**
 * Keeps only digits for whole-number currency/fee fields, blocking 'e', '+', '-', '.', and text.
 */
export function sanitizeIntegerInput(raw: string, maxDigits = 9): string {
  return raw.replace(/\D/g, "").slice(0, maxDigits);
}

/**
 * Converts sanitized digit text into an optional finite integer (never NaN).
 */
export function parseOptionalInteger(digits: string): number | undefined {
  const clean = sanitizeIntegerInput(digits);
  if (!clean) return undefined;
  const num = Number.parseInt(clean, 10);
  return Number.isFinite(num) ? num : undefined;
}

/**
 * Uppercases and keeps only alphanumeric characters for GSTIN / PAN fields (max 15 chars).
 */
export function sanitizeGstinPanInput(raw: string, maxChars = 20): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, maxChars);
}

/**
 * Validates an optional Indian PAN (10 chars) or GSTIN (15 chars).
 */
export function isValidGstinOrPan(raw?: string | null): boolean {
  const clean = (raw ?? "").trim().toUpperCase();
  if (!clean) return true;
  return PAN_REGEX.test(clean) || GSTIN_REGEX.test(clean);
}

/**
 * Checks whether an optional date string parses cleanly into a real calendar date.
 */
export function isValidOptionalIsoDate(raw?: string | null): boolean {
  const clean = (raw ?? "").trim();
  if (!clean) return true;
  return !Number.isNaN(Date.parse(clean));
}
