import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireRoles, requireSession } from "@/lib/server";
import { userSettingsServerService } from "@/services/server";
import type { ModuleKey } from "@/types";

const permSchema = z.object({
  role: z.enum(["SUPER_ADMIN", "SALES_EXECUTIVE", "CUSTOMER"]).optional(),
  permissions: z.array(z.string()).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const { id } = await params;
    const body = await parseJsonBody(req, permSchema);
    const updated = await userSettingsServerService.updateUserPermissions(id, {
      role: body.role,
      permissions: body.permissions as ModuleKey[] | undefined,
    });
    return okJson(updated);
  } catch (err) {
    return errorJson(err);
  }
}
