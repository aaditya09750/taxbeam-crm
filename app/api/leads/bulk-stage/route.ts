import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { leadServerService } from "@/services/server";

const bulkStageSchema = z.object({
  leadIds: z.array(z.string()).min(1),
  stageId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "leads");
    const body = await parseJsonBody(req, bulkStageSchema);
    await leadServerService.bulkUpdateStage(session, body.leadIds, body.stageId);
    return okJson({ updated: body.leadIds.length });
  } catch (err) {
    return errorJson(err);
  }
}
