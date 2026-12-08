import type { NextRequest } from "next/server";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { customerStageUpdateSchema } from "@/lib/validations";
import { customerPortalServerService } from "@/services/server";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "customers");
    const { id } = await params;
    const body = await parseJsonBody(req, customerStageUpdateSchema);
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
