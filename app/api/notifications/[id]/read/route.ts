import type { NextRequest } from "next/server";
import { errorJson, okJson, requireSession } from "@/lib/server";
import { userSettingsServerService } from "@/services/server";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    const { id } = await params;
    await userSettingsServerService.markNotificationRead(session, id);
    return okJson({ read: true });
  } catch (err) {
    return errorJson(err);
  }
}
