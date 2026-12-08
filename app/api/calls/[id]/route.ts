import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { callServerService } from "@/services/server";

const patchCallSchema = z.object({
  outcome: z.enum([
    "INTERESTED",
    "CALLBACK_REQUESTED",
    "DOCUMENTS_PENDING",
    "NO_ANSWER",
    "NOT_INTERESTED",
    "RESOLVED",
  ]),
  notes: z.string().max(1000),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "calls");
    const { id } = await params;
    const body = await parseJsonBody(req, patchCallSchema);
    const updated = await callServerService.updateNotes(session, id, body);
    return okJson(updated);
  } catch (err) {
    return errorJson(err);
  }
}
