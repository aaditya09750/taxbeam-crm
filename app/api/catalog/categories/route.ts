import type { NextRequest } from "next/server";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireRoles, requireSession } from "@/lib/server";
import { serviceCategorySchema } from "@/lib/validations";
import { catalogServerService } from "@/services/server";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session);
    const categories = await catalogServerService.listCategories();
    return okJson(categories);
  } catch (err) {
    return errorJson(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const body = await parseJsonBody(req, serviceCategorySchema);
    const created = await catalogServerService.createCategory(body);
    return okJson(created, 201);
  } catch (err) {
    return errorJson(err);
  }
}
