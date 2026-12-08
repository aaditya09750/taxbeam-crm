import type { NextRequest } from "next/server";
import { ApiError, errorJson, okJson, requireRoles, requireSession } from "@/lib/server";
import { reminderServerService } from "@/services/server";

async function authorizeCronOrAdmin(req: NextRequest): Promise<void> {
  const expected = process.env.CRON_SECRET?.trim();
  const headerSecret = req.headers.get("x-cron-secret")?.trim();
  const authHeader = req.headers.get("authorization")?.trim();
  const bearerSecret = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (expected && (headerSecret === expected || bearerSecret === expected)) {
    return;
  }

  if (headerSecret || bearerSecret) {
    throw new ApiError(401, "UNAUTHORIZED", "Invalid cron secret token.");
  }

  const session = await requireSession(req);
  requireRoles(session, ["SUPER_ADMIN"]);
}

async function handleSync(req: NextRequest) {
  try {
    await authorizeCronOrAdmin(req);
    const result = await reminderServerService.syncOverdueReminders();
    return okJson(result);
  } catch (err) {
    return errorJson(err);
  }
}

export async function GET(req: NextRequest) {
  return handleSync(req);
}

export async function POST(req: NextRequest) {
  return handleSync(req);
}
