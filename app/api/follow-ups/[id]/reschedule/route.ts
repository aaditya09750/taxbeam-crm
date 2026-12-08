import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { taskFollowUpServerService } from "@/services/server";

const rescheduleSchema = z.object({
  nextScheduledAt: z.string().min(1),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "follow-ups");
    const { id } = await params;
    const body = await parseJsonBody(req, rescheduleSchema);
    const updated = await taskFollowUpServerService.rescheduleFollowUp(id, body.nextScheduledAt);
    return okJson(updated);
  } catch (err) {
    return errorJson(err);
  }
}
