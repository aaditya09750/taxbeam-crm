import type { NextRequest } from "next/server";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { rescheduleFollowUpSchema } from "@/lib/validations";
import { taskFollowUpServerService } from "@/services/server";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "follow-ups");
    const { id } = await params;
    const body = await parseJsonBody(req, rescheduleFollowUpSchema);
    const updated = await taskFollowUpServerService.rescheduleFollowUp(session, id, body.nextScheduledAt);
    return okJson(updated);
  } catch (err) {
    return errorJson(err);
  }
}
