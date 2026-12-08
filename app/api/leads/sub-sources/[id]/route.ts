import type { NextRequest } from "next/server";
import { errorJson, okJson, requireRoles, requireSession } from "@/lib/server";
import { catalogServerService } from "@/services/server";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const { id } = await params;
    const updated = await catalogServerService.toggleSubSource(id);
    return okJson(updated);
  } catch (err) {
    return errorJson(err);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const { id } = await params;
    await catalogServerService.deleteSubSource(id);
    return okJson({ deleted: true });
  } catch (err) {
    return errorJson(err);
  }
}
