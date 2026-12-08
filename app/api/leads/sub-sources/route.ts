import type { NextRequest } from "next/server";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireRoles, requireSession } from "@/lib/server";
import { leadSubSourceSchema } from "@/lib/validations";
import { catalogServerService } from "@/services/server";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session);
    const items = await catalogServerService.listSubSources();
    return okJson(items);
  } catch (err) {
    return errorJson(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const body = await parseJsonBody(req, leadSubSourceSchema);
    const created = await catalogServerService.createSubSource(body);
    return okJson(created, 201);
  } catch (err) {
    return errorJson(err);
  }
}
