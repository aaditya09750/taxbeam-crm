import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { customerPortalServerService } from "@/services/server";

const updateStageSchema = z.object({
  customerStageId: z.string().min(1),
  officialMessage: z.string().trim().max(1000).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "customers");
    const { id } = await params;
    const body = await parseJsonBody(req, updateStageSchema);
    const updated = await customerPortalServerService.updateCustomerStage(
      session,
      id,
      body.customerStageId,
      body.officialMessage,
    );
    return okJson(updated);
  } catch (err) {
    return errorJson(err);
  }
}
