import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { taskFollowUpServerService } from "@/services/server";

const statusSchema = z.object({
  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED", "OVERDUE"]),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "tasks");
    const { id } = await params;
    const body = await parseJsonBody(req, statusSchema);
    const updated = await taskFollowUpServerService.updateTaskStatus(session, id, body.status);
    return okJson(updated);
  } catch (err) {
    return errorJson(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "tasks");
    const { id } = await params;
    await taskFollowUpServerService.deleteTask(session, id);
    return okJson({ deleted: true });
  } catch (err) {
    return errorJson(err);
  }
}
