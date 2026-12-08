import type { NextRequest } from "next/server";
import { errorJson, okJson, parseJsonBody, requireRoles, requireSession } from "@/lib/server";
import { revokeUserSchema } from "@/lib/validations";
import { userSettingsServerService } from "@/services/server";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const { id } = await params;
    const body = await parseJsonBody(req, revokeUserSchema);
    const updated = await userSettingsServerService.revokeUser(session, id, body.reason);
    return okJson(updated);
  } catch (err) {
    return errorJson(err);
  }
}
