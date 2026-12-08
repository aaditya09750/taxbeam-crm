import type { NextRequest } from "next/server";
import { errorJson, okJson, requireSession } from "@/lib/server";
import { userSettingsServerService } from "@/services/server";

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    await userSettingsServerService.markAllNotificationsRead(session);
    return okJson({ readAll: true });
  } catch (err) {
    return errorJson(err);
  }
}
