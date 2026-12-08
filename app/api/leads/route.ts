import type { NextRequest } from "next/server";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { leadFormSchema } from "@/lib/validations";
import { leadServerService } from "@/services/server";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "leads");
    const leads = await leadServerService.list(session);
    return okJson(leads);
  } catch (err) {
    return errorJson(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "leads");
    const body = await parseJsonBody(req, leadFormSchema);
    const created = await leadServerService.create(session, body);
    return okJson(created, 201);
  } catch (err) {
    return errorJson(err);
  }
}
