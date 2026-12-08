import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { leadServerService } from "@/services/server";

const bulkAssignSchema = z.object({
  leadIds: z.array(z.string()).min(1),
  ownerId: z.string().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "leads");
    const body = await parseJsonBody(req, bulkAssignSchema);
    await leadServerService.bulkAssign(session, body.leadIds, body.ownerId);
    return okJson({ assigned: body.leadIds.length });
  } catch (err) {
    return errorJson(err);
  }
}
