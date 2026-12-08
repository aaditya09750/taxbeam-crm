import {
  ApiError,
  assertValidObjectId,
  isValidObjectId,
  prisma,
  type AuthenticatedSession,
} from "@/lib/server";
import type { EntityType, FollowUpItem, TaskItem, TaskStatus } from "@/types";
import { serializeFollowUp, serializeTask } from "./serializers";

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
      description: string;
      priority: TaskItem["priority"];
      dueDate: string;
      entityType: EntityType | null;
      entityId: string | null;
      entityName: string | null;
      assignedToId: string;
    },
  ): Promise<TaskItem> {
    const assigneeId = isValidObjectId(input.assignedToId) ? input.assignedToId : session.id;
    const owner = await prisma.user.findUnique({
      where: { id: assigneeId },
      select: { id: true, name: true, role: true },
    });
    if (!owner) throw new ApiError(404, "NOT_FOUND", "Assignee account not found.");

    const validEntityId = isValidObjectId(input.entityId) ? input.entityId : null;
    const row = await prisma.task.create({
      data: {
        title: input.title.trim(),
        description: input.description.trim(),
        priority: input.priority,
        status: "PENDING",
        dueDate: new Date(input.dueDate),
        entityType: validEntityId ? input.entityType : null,
        entityId: validEntityId,
        entityName: input.entityName?.trim() || null,
        assignedToId: owner.id,
        assignedToName: owner.name,
        createdByName: session.name,
      },
    });

    if (validEntityId && input.entityType) {
      await prisma.activityEntry.create({
        data: {
          entityType: input.entityType,
          entityId: validEntityId,
          kind: "TASK",
          title: `Task Assigned: ${row.title}`,
          description: `Assigned to ${owner.name}.`,
          actorName: session.name,
        },
      });
    }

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
    const entityId = assertValidObjectId(input.entityId, input.entityType);
    const assigneeId = isValidObjectId(input.assignedToId) ? input.assignedToId : session.id;
    const owner = await prisma.user.findUnique({
      where: { id: assigneeId },
      select: { id: true, name: true },
    });
    if (!owner) throw new ApiError(404, "NOT_FOUND", "Assignee account not found.");

    const scheduledAt = new Date(input.scheduledAt);
    const row = await prisma.followUp.create({
      data: {
        entityType: input.entityType,
        entityId,
        entityName: input.entityName.trim(),
        phoneNumber: input.phoneNumber.trim(),
        scheduledAt,
        status: "UPCOMING",
        remarks: input.remarks.trim(),
        assignedToId: owner.id,
        assignedToName: owner.name,
        channelHint: input.channelHint,
      },
    });

    if (input.entityType === "LEAD") {
      await prisma.lead.update({
        where: { id: entityId },
        data: { nextFollowUpAt: scheduledAt },
      });
    }

    await prisma.activityEntry.create({
      data: {
        entityType: input.entityType,
        entityId,
        kind: "FOLLOW_UP",
        title: `Follow-Up Scheduled (${input.channelHint})`,
        description: input.remarks.trim(),
        actorName: session.name,
      },
    });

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

    await prisma.followUp.update({
      where: { id },
      data: {
        status: "COMPLETED",
        outcomeNote: input.outcomeNote.trim(),
        completedAt: new Date(),
      },
    });

    if (input.nextScheduledAt?.trim()) {
      const nextAt = new Date(input.nextScheduledAt);
      await prisma.followUp.create({
        data: {
          entityType: target.entityType,
          entityId: target.entityId,
          entityName: target.entityName,
          phoneNumber: target.phoneNumber,
          scheduledAt: nextAt,
          status: "UPCOMING",
          remarks: input.nextRemarks?.trim() || `Chained from: ${input.outcomeNote.trim()}`,
          assignedToId: target.assignedToId,
          assignedToName: target.assignedToName,
          channelHint: target.channelHint,
        },
      });
      if (target.entityType === "LEAD") {
        await prisma.lead.update({
          where: { id: target.entityId },
          data: { nextFollowUpAt: nextAt },
        });
      }
    }

    await prisma.activityEntry.create({
      data: {
        entityType: target.entityType,
        entityId: target.entityId,
        kind: "FOLLOW_UP",
        title: "Follow-Up Completed",
        description: input.outcomeNote.trim(),
        actorName: session.name,
      },
    });
  },

  async rescheduleFollowUp(followUpIdRaw: string, nextScheduledAt: string): Promise<FollowUpItem> {
    const id = assertValidObjectId(followUpIdRaw, "Follow-up");
    const target = await prisma.followUp.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, "NOT_FOUND", "Follow-up not found.");

    const nextAt = new Date(nextScheduledAt);
    const updated = await prisma.followUp.update({
      where: { id },
      data: { scheduledAt: nextAt, status: "UPCOMING" },
    });

    if (target.entityType === "LEAD") {
      await prisma.lead.update({
        where: { id: target.entityId },
        data: { nextFollowUpAt: nextAt },
      });
    }

    return serializeFollowUp(updated);
  },
};
