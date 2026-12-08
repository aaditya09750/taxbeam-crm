import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  ApiError,
  assertLeadScopeAccess,
  errorJson,
  okJson,
  parseJsonBody,
  requireCrmStaff,
  requireSession,
} from "@/lib/server";
import { leadServerService } from "@/services/server";

const noteSchema = z.object({
  note: z.string().trim().min(1, "Note cannot be empty").max(1000),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "leads");
    const { id } = await params;
    const lead = await leadServerService.getById(session, id);
    if (!lead) throw new ApiError(404, "NOT_FOUND", "Lead not found.");
    assertLeadScopeAccess(session, lead);

    const body = await parseJsonBody(req, noteSchema);
    const entry = await leadServerService.appendActivity({
      entityType: "LEAD",
      entityId: id,
      kind: "NOTE",
      title: "Executive Note Added",
      description: body.note,
      actorName: session.name,
    });
    return okJson(entry, 201);
  } catch (err) {
    return errorJson(err);
  }
}
