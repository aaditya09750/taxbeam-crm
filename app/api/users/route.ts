import type { NextRequest } from "next/server";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireRoles, requireSession } from "@/lib/server";
import { userFormSchema } from "@/lib/validations";
import { userSettingsServerService } from "@/services/server";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session);
    const users = await userSettingsServerService.listUsers(session);
    return okJson(users);
  } catch (err) {
    return errorJson(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const body = await parseJsonBody(req, userFormSchema);
    const created = await userSettingsServerService.createUser(body);
    return okJson(created, 201);
  } catch (err) {
    return errorJson(err);
  }
}
