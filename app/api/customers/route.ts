import type { NextRequest } from "next/server";
import { errorJson, okJson, requireCrmStaff, requireSession } from "@/lib/server";
import { customerPortalServerService } from "@/services/server";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "customers");
    const list = await customerPortalServerService.listCustomers(session);
    return okJson(list);
  } catch (err) {
    return errorJson(err);
  }
}
