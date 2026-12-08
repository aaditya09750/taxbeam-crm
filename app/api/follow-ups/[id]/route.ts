import type { NextRequest } from "next/server";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { updateFollowUpSchema } from "@/lib/validations";
import { taskFollowUpServerService } from "@/services/server";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "follow-ups");
    const { id } = await params;
    const body = await parseJsonBody(req, updateFollowUpSchema);
    const updated = await taskFollowUpServerService.updateFollowUp(session, id, body);
    return okJson(updated);
  } catch (err) {
    return errorJson(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "follow-ups");
    const { id } = await params;
    await taskFollowUpServerService.deleteFollowUp(session, id);
    return okJson({ deleted: true });
  } catch (err) {
    return errorJson(err);
  }
}
