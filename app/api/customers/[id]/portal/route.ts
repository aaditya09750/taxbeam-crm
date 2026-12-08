import type { NextRequest } from "next/server";
import { errorJson, okJson, requireCrmStaff, requireSession } from "@/lib/server";
import { customerPortalServerService } from "@/services/server";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "customers");
    const { id } = await params;
    const updated = await customerPortalServerService.togglePortal(session, id);
    return okJson(updated);
  } catch (err) {
    return errorJson(err);
  }
}
