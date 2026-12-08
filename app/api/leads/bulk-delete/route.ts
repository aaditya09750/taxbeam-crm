import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireRoles, requireSession } from "@/lib/server";
import { leadServerService } from "@/services/server";

const bulkDeleteSchema = z.object({
  leadIds: z.array(z.string()).min(1),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const body = await parseJsonBody(req, bulkDeleteSchema);
    await leadServerService.deleteMany(session, body.leadIds);
    return okJson({ deleted: body.leadIds.length });
  } catch (err) {
    return errorJson(err);
  }
}
