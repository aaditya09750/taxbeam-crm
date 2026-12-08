import type { NextRequest } from "next/server";
import { errorJson, okJson, requireCrmStaff, requireSession } from "@/lib/server";
import { reportServerService } from "@/services/server";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "dashboard");
    const summary = await reportServerService.getDashboardOverview(session);
    return okJson(summary);
  } catch (err) {
    return errorJson(err);
  }
}
