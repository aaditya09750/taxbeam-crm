import type { NextRequest } from "next/server";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireRoles, requireSession } from "@/lib/server";
import { pipelineStageSchema } from "@/lib/validations";
import { userSettingsServerService } from "@/services/server";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session);
    const stages = await userSettingsServerService.listStages();
    return okJson(stages);
  } catch (err) {
    return errorJson(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const body = await parseJsonBody(req, pipelineStageSchema);
    const created = await userSettingsServerService.addStage(body);
    return okJson(created, 201);
  } catch (err) {
    return errorJson(err);
  }
}
