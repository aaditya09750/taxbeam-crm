import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireRoles, requireSession } from "@/lib/server";
import { catalogServerService } from "@/services/server";

const patchServiceSchema = z.object({
  toggle: z.boolean().optional(),
  categoryId: z.string().trim().min(1).optional(),
  name: z.string().trim().min(2).optional(),
  code: z.string().trim().min(2).optional(),
  defaultFeeInr: z.number().nonnegative().optional(),
  active: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const { id } = await params;
    const body = await parseJsonBody(req, patchServiceSchema);
    if (body.toggle) {
      const updated = await catalogServerService.toggleService(id);
      return okJson(updated);
    }
    const updated = await catalogServerService.updateService(id, body);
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
    await catalogServerService.deleteService(id);
    return okJson({ deleted: true });
  } catch (err) {
    return errorJson(err);
  }
}
