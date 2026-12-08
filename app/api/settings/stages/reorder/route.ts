import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireRoles, requireSession } from "@/lib/server";
import { userSettingsServerService } from "@/services/server";

const reorderSchema = z.object({
  stageId: z.string().min(1),
  direction: z.enum(["up", "down"]),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const body = await parseJsonBody(req, reorderSchema);
    await userSettingsServerService.reorderStage(body.stageId, body.direction);
    return okJson({ reordered: true });
  } catch (err) {
    return errorJson(err);
  }
}
