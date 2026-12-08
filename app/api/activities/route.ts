import type { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError, errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { customerPortalServerService, leadServerService } from "@/services/server";
import type { EntityType } from "@/types";

const createActivitySchema = z.object({
  entityType: z.enum(["LEAD", "CUSTOMER"]),
  entityId: z.string().trim().min(1, "Entity ID is required"),
  kind: z.enum(["NOTE", "CALL", "FOLLOW_UP", "TASK"]).optional(),
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(1, "Activity note cannot be empty").max(1000),
});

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

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session);
    const body = await parseJsonBody(req, createActivitySchema);

    if (body.entityType === "LEAD") {
      const lead = await leadServerService.getById(session, body.entityId);
      if (!lead) throw new ApiError(404, "NOT_FOUND", "Lead record not found.");
    } else {
      const cust = await customerPortalServerService.getCustomerById(session, body.entityId);
      if (!cust) throw new ApiError(404, "NOT_FOUND", "Customer record not found.");
    }

    const created = await leadServerService.appendActivity({
      entityType: body.entityType,
      entityId: body.entityId,
      kind: body.kind ?? "NOTE",
      title: body.title?.trim() || "Executive Note Added",
      description: body.description,
      actorName: session.name,
    });
    return okJson(created, 201);
  } catch (err) {
    return errorJson(err);
  }
}
