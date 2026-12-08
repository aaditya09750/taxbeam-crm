import type { NextRequest } from "next/server";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireRoles, requireSession } from "@/lib/server";
import { taxServiceSchema } from "@/lib/validations";
import { catalogServerService } from "@/services/server";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session);
    const services = await catalogServerService.listServices();
    return okJson(services);
  } catch (err) {
    return errorJson(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const body = await parseJsonBody(req, taxServiceSchema);
    const created = await catalogServerService.createService(body);
    return okJson(created, 201);
  } catch (err) {
    return errorJson(err);
  }
}
