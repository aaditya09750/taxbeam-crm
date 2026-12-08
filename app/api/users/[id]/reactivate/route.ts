import type { NextRequest } from "next/server";
import { errorJson, okJson, requireRoles, requireSession } from "@/lib/server";
import { userSettingsServerService } from "@/services/server";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const { id } = await params;
    const updated = await userSettingsServerService.reactivateUser(id);
    return okJson(updated);
  } catch (err) {
    return errorJson(err);
  }
}
