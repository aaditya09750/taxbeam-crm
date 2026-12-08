import type { NextRequest } from "next/server";
import { ApiError, errorJson, okJson, requireCrmStaff, requireSession } from "@/lib/server";
import { customerPortalServerService, leadServerService } from "@/services/server";
import type { EntityType } from "@/types";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session);
    const { searchParams } = new URL(req.url);
    const entityType = searchParams.get("entityType") as EntityType | null;
    const entityId = searchParams.get("entityId");
    if (!entityType || !entityId || (entityType !== "LEAD" && entityType !== "CUSTOMER")) {
      throw new ApiError(400, "INVALID_PARAMS", "entityType and entityId are required.");
    }

    if (entityType === "LEAD") {
      await leadServerService.getById(session, entityId);
    } else {
      await customerPortalServerService.getCustomerById(session, entityId);
    }

    const items = await leadServerService.listActivities(entityType, entityId);
    return okJson(items);
  } catch (err) {
    return errorJson(err);
  }
}
