import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireRoles, requireSession } from "@/lib/server";
import { userSettingsServerService } from "@/services/server";

const toggleSchema = z.object({
  provider: z.enum(["ZOOM_PHONE", "RINGCENTRAL"]),
});

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session);
    const list = await userSettingsServerService.listCallingConnections();
    return okJson(list);
  } catch (err) {
    return errorJson(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const body = await parseJsonBody(req, toggleSchema);
    const list = await userSettingsServerService.toggleCallingConnection(body.provider);
    return okJson(list);
  } catch (err) {
    return errorJson(err);
  }
}
