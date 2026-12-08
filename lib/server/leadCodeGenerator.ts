import { ApiError } from "./apiResponse";
import { prisma } from "./prisma";
import { cleanOptionalString } from "./sanitize";

/**
 * Computes the next sequential TB-L-xxx code from existing records.
 */
export async function generateNextLeadCode(attempt = 0): Promise<string> {
  const rows = await prisma.lead.findMany({ select: { leadCode: true } });
  let maxNumber = 100;
  for (const row of rows) {
    const match = /^TB-L-(\d+)$/i.exec(row.leadCode);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNumber) maxNumber = parsed;
    }
  }
  return `TB-L-${maxNumber + 1 + attempt}`;
}

/**
 * Computes the next sequential TB-C-xxx customer code from existing records.
 */
export async function generateNextCustomerCode(attempt = 0): Promise<string> {
  const rows = await prisma.customer.findMany({ select: { customerCode: true } });
  let maxNumber = 40;
  for (const row of rows) {
    const match = /^TB-C-(\d+)$/i.exec(row.customerCode);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNumber) maxNumber = parsed;
    }
  }
  return `TB-C-${String(maxNumber + 1 + attempt).padStart(3, "0")}`;
}

/**
 * Checks whether a Prisma call threw a P2002 unique constraint collision.
 */
export function isUniqueConstraintCollision(err: unknown, fieldHint?: string): boolean {
  if (typeof err !== "object" || err === null) return false;
  const record = err as { code?: unknown; meta?: { target?: unknown } };
  if (record.code !== "P2002") return false;
  if (!fieldHint) return true;
  const target = String(record.meta?.target ?? "");
  return target.includes(fieldHint) || target === "";
}

/**
 * Validates and parses a required or optional ISO/date string safely.
 */
export function parseValidDate(raw: string, fieldLabel = "Date"): Date {
  const clean = raw.trim();
  const parsed = new Date(clean);
  if (!clean || Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, "INVALID_DATE", `${fieldLabel} is invalid.`);
  }
  return parsed;
}

/**
 * Parses an optional date string, returning null when blank or throwing on malformed dates.
 */
export function parseOptionalValidDate(raw?: string | null, fieldLabel = "Date"): Date | null {
  const clean = cleanOptionalString(raw);
  if (!clean) return null;
  return parseValidDate(clean, fieldLabel);
}
