import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { taskFollowUpServerService } from "@/services/server";

const createFollowUpSchema = z.object({
  entityType: z.enum(["LEAD", "CUSTOMER"]),
  entityId: z.string().min(1),
  entityName: z.string().trim().min(1),
  phoneNumber: z.string().trim().min(6),
  scheduledAt: z.string().min(1),
  remarks: z.string().trim().min(2),
  assignedToId: z.string().min(1),
  channelHint: z.enum(["CALL", "EMAIL", "MEETING"]),
});

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "follow-ups");
    const items = await taskFollowUpServerService.listFollowUps(session);
    return okJson(items);
  } catch (err) {
    return errorJson(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "follow-ups");
    const body = await parseJsonBody(req, createFollowUpSchema);
    const created = await taskFollowUpServerService.createFollowUp(session, body);
    return okJson(created, 201);
  } catch (err) {
    return errorJson(err);
  }
}
