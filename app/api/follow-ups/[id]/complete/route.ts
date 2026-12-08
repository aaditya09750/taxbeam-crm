import type { NextRequest } from "next/server";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { completeFollowUpSchema } from "@/lib/validations";
import { taskFollowUpServerService } from "@/services/server";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "follow-ups");
    const { id } = await params;
    const body = await parseJsonBody(req, completeFollowUpSchema);
    await taskFollowUpServerService.completeFollowUp(session, id, body);
    return okJson({ completed: true });
  } catch (err) {
    return errorJson(err);
  }
}
