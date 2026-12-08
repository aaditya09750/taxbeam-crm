import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireSession } from "@/lib/server";
import { customerPortalServerService } from "@/services/server";

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2),
  phone: z.string().trim().min(8),
});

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
    const body = await parseJsonBody(req, updateProfileSchema);
    const overview = await customerPortalServerService.updatePortalProfile(session, body);
    return okJson(overview);
  } catch (err) {
    return errorJson(err);
  }
}
