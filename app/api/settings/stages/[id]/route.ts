import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireRoles, requireSession } from "@/lib/server";
import { userSettingsServerService } from "@/services/server";

const updateStageSchema = z.object({
  name: z.string().trim().min(2).optional(),
  colorTone: z.enum(["lime", "forest", "positive", "warning", "danger", "neutral"]).optional(),
  notifyOnEntry: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const { id } = await params;
    const body = await parseJsonBody(req, updateStageSchema);
    const updated = await userSettingsServerService.updateStage(id, body);
    return okJson(updated);
  } catch (err) {
    return errorJson(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const { id } = await params;
    await userSettingsServerService.deleteStage(id);
    return okJson({ deleted: true });
  } catch (err) {
    return errorJson(err);
  }
}
