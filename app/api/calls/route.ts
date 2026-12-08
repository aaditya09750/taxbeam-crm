import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { callServerService } from "@/services/server";

const createCallSchema = z.object({
  provider: z.enum(["ZOOM_PHONE", "RINGCENTRAL"]),
  entityType: z.enum(["LEAD", "CUSTOMER"]),
  entityId: z.string(),
  entityName: z.string().trim().min(1),
  phoneNumber: z.string().trim().min(6),
  status: z.enum(["INITIATED", "RINGING", "CONNECTED", "COMPLETED", "MISSED", "FAILED"]),
  outcome: z.enum([
    "INTERESTED",
    "CALLBACK_REQUESTED",
    "DOCUMENTS_PENDING",
    "NO_ANSWER",
    "NOT_INTERESTED",
    "RESOLVED",
  ]),
  durationSeconds: z.number().nonnegative(),
  notes: z.string().max(1000),
});

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "calls");
    const calls = await callServerService.list(session);
    return okJson(calls);
  } catch (err) {
    return errorJson(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "calls");
    const body = await parseJsonBody(req, createCallSchema);
    const created = await callServerService.create(session, body);
    return okJson(created, 201);
  } catch (err) {
    return errorJson(err);
  }
}
