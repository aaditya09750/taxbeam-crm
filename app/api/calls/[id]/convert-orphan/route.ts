import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { callServerService } from "@/services/server";

const convertOrphanSchema = z.object({
  fullName: z.string().trim().min(2),
  businessName: z.string().trim().min(1),
  email: z.string().trim().email(),
  serviceCategory: z.string().trim().min(2),
  assignedToId: z.string().nullable(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "calls");
    const { id } = await params;
    const body = await parseJsonBody(req, convertOrphanSchema);
    const createdLead = await callServerService.convertOrphanToLead(session, id, body);
    return okJson(createdLead, 201);
  } catch (err) {
    return errorJson(err);
  }
}
