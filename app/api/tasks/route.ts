import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { taskFollowUpServerService } from "@/services/server";

const createTaskSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().max(600).optional(),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
  dueDate: z.string().min(1),
  entityType: z.enum(["LEAD", "CUSTOMER"]).nullable().optional(),
  entityId: z.string().nullable().optional(),
  entityName: z.string().nullable().optional(),
  assignedToId: z.string().min(1),
});

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "tasks");
    const tasks = await taskFollowUpServerService.listTasks(session);
    return okJson(tasks);
  } catch (err) {
    return errorJson(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "tasks");
    const body = await parseJsonBody(req, createTaskSchema);
    const created = await taskFollowUpServerService.createTask(session, body);
    return okJson(created, 201);
  } catch (err) {
    return errorJson(err);
  }
}
