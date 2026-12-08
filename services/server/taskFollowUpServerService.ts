import {
  ApiError,
  assertLeadScopeAccess,
  assertValidObjectId,
  isValidObjectId,
  parseValidDate,
  prisma,
  type AuthenticatedSession,
} from "@/lib/server";
import type { EntityType, FollowUpItem, TaskItem, TaskStatus } from "@/types";
import { serializeFollowUp, serializeTask } from "./serializers";

async function assertEntityVisibleToStaff(
  session: AuthenticatedSession,
  entityType: EntityType,
  entityIdRaw: string,
): Promise<{ id: string; displayName: string; phone: string }> {
  const entityId = assertValidObjectId(entityIdRaw, entityType === "LEAD" ? "Lead" : "Customer");
  if (entityType === "LEAD") {
    const lead = await prisma.lead.findUnique({ where: { id: entityId } });
    if (!lead) throw new ApiError(404, "NOT_FOUND", "Linked lead record not found.");
    assertLeadScopeAccess(session, lead);
    return { id: lead.id, displayName: lead.fullName, phone: lead.phone };
  }
  const customer = await prisma.customer.findUnique({ where: { id: entityId } });
  if (!customer) throw new ApiError(404, "NOT_FOUND", "Linked customer record not found.");
  if (session.role !== "SUPER_ADMIN" && customer.assignedToId !== session.id) {
    throw new ApiError(403, "FORBIDDEN", "Access denied to linked customer record.");
  }
  return { id: customer.id, displayName: customer.fullName, phone: customer.phone };
}

async function syncLeadNextFollowUpAt(entityType: EntityType, entityId: string): Promise<void> {
  if (entityType !== "LEAD") return;
  const nextPending = await prisma.followUp.findFirst({
    where: {
      entityType: "LEAD",
      entityId,
      status: { in: ["UPCOMING", "OVERDUE"] },
    },
    orderBy: { scheduledAt: "asc" },
    select: { scheduledAt: true },
  });
  await prisma.lead.update({
    where: { id: entityId },
    data: { nextFollowUpAt: nextPending?.scheduledAt ?? null },
  });
}

function assertFollowUpScope(
  session: AuthenticatedSession,
  followUp: { assignedToId: string },
): void {
  if (session.role === "SUPER_ADMIN") return;
  if (session.role !== "SALES_EXECUTIVE" || followUp.assignedToId !== session.id) {
    throw new ApiError(403, "FORBIDDEN", "You can only manage follow-ups assigned to you.");
  }
}

export const taskFollowUpServerService = {
  async listTasks(session: AuthenticatedSession): Promise<TaskItem[]> {
    const where = session.role === "SUPER_ADMIN" ? {} : { assignedToId: session.id };
    const rows = await prisma.task.findMany({ where, orderBy: { dueDate: "asc" } });
    return rows.map(serializeTask);
  },

  async createTask(
    session: AuthenticatedSession,
    input: {
      title: string;
      description?: string | null;
      priority: TaskItem["priority"];
      dueDate: string;
      entityType?: EntityType | null;
      entityId?: string | null;
      entityName?: string | null;
      assignedToId: string;
    },
  ): Promise<TaskItem> {
    const dueDate = parseValidDate(input.dueDate, "Deadline");
    const assigneeId = isValidObjectId(input.assignedToId) ? input.assignedToId : session.id;
    const owner = await prisma.user.findUnique({
      where: { id: assigneeId },
      select: { id: true, name: true, role: true, active: true },
    });
    if (!owner || !owner.active) {
      throw new ApiError(404, "NOT_FOUND", "Active assignee account not found.");
    }

    let validEntityId: string | null = null;
    let resolvedEntityType: EntityType | null = null;
    let resolvedEntityName = input.entityName?.trim() || null;

    if (input.entityType && isValidObjectId(input.entityId)) {
      const entity = await assertEntityVisibleToStaff(session, input.entityType, input.entityId);
      validEntityId = entity.id;
      resolvedEntityType = input.entityType;
      resolvedEntityName = resolvedEntityName || entity.displayName;
    }

    const row = await prisma.task.create({
      data: {
        title: input.title.trim(),
        description: (input.description ?? "").trim(),
        priority: input.priority,
        status: "PENDING",
        dueDate,
        entityType: resolvedEntityType,
        entityId: validEntityId,
        entityName: resolvedEntityName,
        assignedToId: owner.id,
        assignedToName: owner.name,
        createdByName: session.name,
      },
    });

    const sideEffects: Promise<unknown>[] = [];
    if (validEntityId && resolvedEntityType) {
      sideEffects.push(
        prisma.activityEntry.create({
          data: {
            entityType: resolvedEntityType,
            entityId: validEntityId,
            kind: "TASK",
            title: `Task Assigned: ${row.title}`,
            description: `Assigned to ${owner.name} (${row.priority} priority).`,
            actorName: session.name,
          },
        }),
      );
    }
    if (owner.id !== session.id) {
      sideEffects.push(
        prisma.notification.create({
          data: {
            recipientRole: owner.role,
            recipientUserId: owner.id,
            category: "TASK_DUE",
            title: `Task Assigned: ${row.title}`,
            message: `${session.name} assigned a ${row.priority.toLowerCase()} task${
              resolvedEntityName ? ` for ${resolvedEntityName}` : ""
            }.`,
            entityType: resolvedEntityType ?? undefined,
            entityId: validEntityId ?? undefined,
          },
        }),
      );
    }
    await Promise.all(sideEffects);

    return serializeTask(row);
  },

  async updateTaskStatus(
    session: AuthenticatedSession,
    taskIdRaw: string,
    status: TaskStatus,
  ): Promise<TaskItem> {
    const id = assertValidObjectId(taskIdRaw, "Task");
    const task = await prisma.task.findUnique({ where: { id } });
    if (!task) throw new ApiError(404, "NOT_FOUND", "Task not found.");
    if (session.role !== "SUPER_ADMIN" && task.assignedToId !== session.id) {
      throw new ApiError(403, "FORBIDDEN", "You can only update your own assigned tasks.");
    }

    const updated = await prisma.task.update({
      where: { id },
      data: {
        status,
        completedAt: status === "COMPLETED" ? new Date() : null,
      },
    });

    if (task.entityId && task.entityType && status === "COMPLETED") {
      await prisma.activityEntry.create({
        data: {
          entityType: task.entityType,
          entityId: task.entityId,
          kind: "TASK",
          title: `Task Completed: ${task.title}`,
          description: `Marked completed by ${session.name}.`,
          actorName: session.name,
        },
      });
    }

    return serializeTask(updated);
  },

  async deleteTask(session: AuthenticatedSession, taskIdRaw: string): Promise<void> {
    const id = assertValidObjectId(taskIdRaw, "Task");
    const task = await prisma.task.findUnique({ where: { id } });
    if (!task) return;
    if (session.role !== "SUPER_ADMIN" && task.assignedToId !== session.id) {
      throw new ApiError(403, "FORBIDDEN", "Access denied.");
    }
    await prisma.task.delete({ where: { id } });
  },

  async listFollowUps(session: AuthenticatedSession): Promise<FollowUpItem[]> {
    const where = session.role === "SUPER_ADMIN" ? {} : { assignedToId: session.id };
    const rows = await prisma.followUp.findMany({ where, orderBy: { scheduledAt: "asc" } });
    return rows.map(serializeFollowUp);
  },

  async createFollowUp(
    session: AuthenticatedSession,
    input: {
      entityType: EntityType;
      entityId: string;
      entityName: string;
      phoneNumber: string;
      scheduledAt: string;
      remarks: string;
      assignedToId: string;
      channelHint: FollowUpItem["channelHint"];
    },
  ): Promise<FollowUpItem> {
    const scheduledAt = parseValidDate(input.scheduledAt, "Follow-up date");
    const entity = await assertEntityVisibleToStaff(session, input.entityType, input.entityId);

    const assigneeId = isValidObjectId(input.assignedToId) ? input.assignedToId : session.id;
    const owner = await prisma.user.findUnique({
      where: { id: assigneeId },
      select: { id: true, name: true, role: true, active: true },
    });
    if (!owner || !owner.active) {
      throw new ApiError(404, "NOT_FOUND", "Active assignee account not found.");
    }

    const row = await prisma.followUp.create({
      data: {
        entityType: input.entityType,
        entityId: entity.id,
        entityName: input.entityName.trim() || entity.displayName,
        phoneNumber: input.phoneNumber.trim() || entity.phone,
        scheduledAt,
        status: scheduledAt.getTime() < Date.now() ? "OVERDUE" : "UPCOMING",
        remarks: input.remarks.trim(),
        assignedToId: owner.id,
        assignedToName: owner.name,
        channelHint: input.channelHint,
      },
    });

    await Promise.all([
      syncLeadNextFollowUpAt(input.entityType, entity.id),
      prisma.activityEntry.create({
        data: {
          entityType: input.entityType,
          entityId: entity.id,
          kind: "FOLLOW_UP",
          title: `Follow-Up Scheduled (${input.channelHint})`,
          description: `${input.remarks.trim()} (Assigned to ${owner.name})`,
          actorName: session.name,
        },
      }),
      ...(owner.id !== session.id
        ? [
            prisma.notification.create({
              data: {
                recipientRole: owner.role,
                recipientUserId: owner.id,
                category: "FOLLOW_UP",
                title: `Follow-Up Scheduled: ${row.entityName}`,
                message: `${session.name} scheduled a ${input.channelHint.toLowerCase()} follow-up: "${row.remarks}"`,
                entityType: input.entityType,
                entityId: entity.id,
              },
            }),
          ]
        : []),
    ]);

    return serializeFollowUp(row);
  },

  async completeFollowUp(
    session: AuthenticatedSession,
    followUpIdRaw: string,
    input: { outcomeNote: string; nextScheduledAt?: string; nextRemarks?: string },
  ): Promise<void> {
    const id = assertValidObjectId(followUpIdRaw, "Follow-up");
    const target = await prisma.followUp.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, "NOT_FOUND", "Follow-up not found.");
    assertFollowUpScope(session, target);

    await prisma.followUp.update({
      where: { id },
      data: {
        status: "COMPLETED",
        outcomeNote: input.outcomeNote.trim(),
        completedAt: new Date(),
      },
    });

    if (input.nextScheduledAt?.trim()) {
      const nextAt = parseValidDate(input.nextScheduledAt, "Next follow-up date");
      await prisma.followUp.create({
        data: {
          entityType: target.entityType,
          entityId: target.entityId,
          entityName: target.entityName,
          phoneNumber: target.phoneNumber,
          scheduledAt: nextAt,
          status: nextAt.getTime() < Date.now() ? "OVERDUE" : "UPCOMING",
          remarks: input.nextRemarks?.trim() || `Chained from: ${input.outcomeNote.trim()}`,
          assignedToId: target.assignedToId,
          assignedToName: target.assignedToName,
          channelHint: target.channelHint,
        },
      });
    }

    await Promise.all([
      syncLeadNextFollowUpAt(target.entityType as EntityType, target.entityId),
      prisma.activityEntry.create({
        data: {
          entityType: target.entityType,
          entityId: target.entityId,
          kind: "FOLLOW_UP",
          title: "Follow-Up Completed",
          description: input.outcomeNote.trim(),
          actorName: session.name,
        },
      }),
    ]);
  },

  async rescheduleFollowUp(
    session: AuthenticatedSession,
    followUpIdRaw: string,
    nextScheduledAt: string,
  ): Promise<FollowUpItem> {
    const id = assertValidObjectId(followUpIdRaw, "Follow-up");
    const target = await prisma.followUp.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, "NOT_FOUND", "Follow-up not found.");
    assertFollowUpScope(session, target);

    const nextAt = parseValidDate(nextScheduledAt, "Rescheduled date");
    const updated = await prisma.followUp.update({
      where: { id },
      data: {
        scheduledAt: nextAt,
        status: nextAt.getTime() < Date.now() ? "OVERDUE" : "UPCOMING",
        completedAt: null,
      },
    });

    await Promise.all([
      syncLeadNextFollowUpAt(target.entityType as EntityType, target.entityId),
      prisma.activityEntry.create({
        data: {
          entityType: target.entityType,
          entityId: target.entityId,
          kind: "FOLLOW_UP",
          title: "Follow-Up Rescheduled",
          description: `Rescheduled "${target.remarks}" cleanly by ${session.name}.`,
          actorName: session.name,
        },
      }),
    ]);

    return serializeFollowUp(updated);
  },

  async updateFollowUp(
    session: AuthenticatedSession,
    followUpIdRaw: string,
    patch: { remarks?: string; channelHint?: FollowUpItem["channelHint"]; assignedToId?: string },
  ): Promise<FollowUpItem> {
    const id = assertValidObjectId(followUpIdRaw, "Follow-up");
    const target = await prisma.followUp.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, "NOT_FOUND", "Follow-up not found.");
    assertFollowUpScope(session, target);

    let nextOwner = { id: target.assignedToId, name: target.assignedToName, role: "SALES_EXECUTIVE" };
    let ownerChanged = false;
    if (patch.assignedToId && patch.assignedToId !== target.assignedToId) {
      const ownerId = assertValidObjectId(patch.assignedToId, "Assignee");
      const found = await prisma.user.findUnique({
        where: { id: ownerId },
        select: { id: true, name: true, role: true, active: true },
      });
      if (!found || !found.active) {
        throw new ApiError(404, "NOT_FOUND", "Active assignee account not found.");
      }
      nextOwner = found;
      ownerChanged = true;
    }

    const updated = await prisma.followUp.update({
      where: { id },
      data: {
        ...(patch.remarks !== undefined ? { remarks: patch.remarks.trim() } : {}),
        ...(patch.channelHint !== undefined ? { channelHint: patch.channelHint } : {}),
        assignedToId: nextOwner.id,
        assignedToName: nextOwner.name,
      },
    });

    if (ownerChanged && nextOwner.id !== session.id) {
      await prisma.notification.create({
        data: {
          recipientRole: nextOwner.role,
          recipientUserId: nextOwner.id,
          category: "FOLLOW_UP",
          title: `Follow-Up Reassigned: ${updated.entityName}`,
          message: `${session.name} assigned follow-up "${updated.remarks}" to you.`,
          entityType: updated.entityType,
          entityId: updated.entityId,
        },
      });
    }

    return serializeFollowUp(updated);
  },

  async deleteFollowUp(session: AuthenticatedSession, followUpIdRaw: string): Promise<void> {
    const id = assertValidObjectId(followUpIdRaw, "Follow-up");
    const target = await prisma.followUp.findUnique({ where: { id } });
    if (!target) return;
    assertFollowUpScope(session, target);

    await prisma.followUp.delete({ where: { id } });
    await Promise.all([
      syncLeadNextFollowUpAt(target.entityType as EntityType, target.entityId),
      prisma.activityEntry.create({
        data: {
          entityType: target.entityType,
          entityId: target.entityId,
          kind: "FOLLOW_UP",
          title: "Follow-Up Removed",
          description: `Removed scheduled follow-up "${target.remarks}".`,
          actorName: session.name,
        },
      }),
    ]);
  },
};
