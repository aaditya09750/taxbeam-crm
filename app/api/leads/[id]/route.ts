import type { NextRequest } from "next/server";
import { ApiError, errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { leadFormSchema } from "@/lib/validations";
import { leadServerService } from "@/services/server";

const partialLeadSchema = leadFormSchema.partial();

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "leads");
    const { id } = await params;
    const lead = await leadServerService.getById(session, id);
    if (!lead) throw new ApiError(404, "NOT_FOUND", "Lead record not found.");
    const [activities, stageHistory, attachments] = await Promise.all([
      leadServerService.listActivities("LEAD", lead.id),
      leadServerService.listStageHistory(lead.id),
      leadServerService.listAttachments(lead.id),
    ]);
    return okJson({ lead, activities, stageHistory, attachments });
  } catch (err) {
    return errorJson(err);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "leads");
    const { id } = await params;
    const body = await parseJsonBody(req, partialLeadSchema);
    const updated = await leadServerService.update(session, id, body);
    return okJson(updated);
  } catch (err) {
    return errorJson(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "leads");
    const { id } = await params;
    await leadServerService.deleteMany(session, [id]);
    return okJson({ deleted: true });
  } catch (err) {
    return errorJson(err);
  }
}
