import type { NextRequest } from "next/server";
import { errorJson, okJson, parseJsonBody, requireSession } from "@/lib/server";
import { portalProfileSchema } from "@/lib/validations";
import { customerPortalServerService } from "@/services/server";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const overview = await customerPortalServerService.getPortalOverviewForUser(session);
    return okJson(overview);
  } catch (err) {
    return errorJson(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const body = await parseJsonBody(req, portalProfileSchema);
    const overview = await customerPortalServerService.updatePortalProfile(session, body);
    return okJson(overview);
  } catch (err) {
    return errorJson(err);
  }
}
