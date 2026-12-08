import type { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError, errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { leadServerService } from "@/services/server";

const attachmentSchema = z.object({
  name: z.string().trim().min(2),
  category: z.enum(["KYC", "GST_CERT", "PROPOSAL", "BANK_STATEMENT", "OTHER"]),
  sizeLabel: z.string().trim().min(1),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "leads");
    const { id } = await params;
    const lead = await leadServerService.getById(session, id);
    if (!lead) throw new ApiError(404, "NOT_FOUND", "Lead not found.");
    const items = await leadServerService.listAttachments(id);
    return okJson(items);
  } catch (err) {
    return errorJson(err);
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "leads");
    const { id } = await params;
    const body = await parseJsonBody(req, attachmentSchema);
    const created = await leadServerService.addAttachment(session, id, body);
    return okJson(created, 201);
  } catch (err) {
    return errorJson(err);
  }
}
