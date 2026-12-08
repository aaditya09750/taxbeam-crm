import type { NextRequest } from "next/server";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { convertLeadSchema } from "@/lib/validations";
import { leadConversionServerService } from "@/services/server";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "leads");
    const { id } = await params;
    const body = await parseJsonBody(req, convertLeadSchema);
    const result = await leadConversionServerService.convertToCustomer(session, id, body);
    return okJson(result, 201);
  } catch (err) {
    return errorJson(err);
  }
}
