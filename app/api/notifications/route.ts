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

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const modeParam = req.nextUrl.searchParams.get("mode");
    const mode = modeParam === "read" ? "read" : "all";
    const result = await userSettingsServerService.clearAllNotifications(session, mode);
    return okJson(result);
  } catch (err) {
    return errorJson(err);
  }
}
