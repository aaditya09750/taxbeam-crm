import type { NextRequest } from "next/server";
import { errorJson, okJson, requireSession } from "@/lib/server";
import { userSettingsServerService } from "@/services/server";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const items = await userSettingsServerService.listNotifications(session);
    return okJson(items);
  } catch (err) {
    return errorJson(err);
  }
}
