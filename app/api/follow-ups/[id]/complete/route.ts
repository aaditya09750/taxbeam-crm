import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { taskFollowUpServerService } from "@/services/server";

const completeSchema = z.object({
  outcomeNote: z.string().trim().min(2),
  nextScheduledAt: z.string().optional(),
  nextRemarks: z.string().optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "follow-ups");
    const { id } = await params;
    const body = await parseJsonBody(req, completeSchema);
    await taskFollowUpServerService.completeFollowUp(session, id, body);
    return okJson({ completed: true });
  } catch (err) {
    return errorJson(err);
  }
}
