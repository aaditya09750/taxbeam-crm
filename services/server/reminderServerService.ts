import { prisma } from "@/lib/server";

export interface ReminderSyncSummary {
  overdueTasksMarked: number;
  overdueFollowUpsMarked: number;
  notificationsCreated: number;
}

/**
 * Transitions expired tasks & follow-ups to OVERDUE and generates deduplicated reminder notifications.
 */
export const reminderServerService = {
  async syncOverdueReminders(): Promise<ReminderSyncSummary> {
    const now = new Date();
    const soonThreshold = new Date(now.getTime() + 60 * 60 * 1000);
    const dedupeSince = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [taskRes, fupRes] = await Promise.all([
      prisma.task.updateMany({
        where: {
          status: { in: ["PENDING", "IN_PROGRESS"] },
          dueDate: { lt: now },
        },
        data: { status: "OVERDUE" },
      }),
      prisma.followUp.updateMany({
        where: {
          status: "UPCOMING",
          scheduledAt: { lt: now },
        },
        data: { status: "OVERDUE" },
      }),
    ]);

    const [overdueTasks, dueFollowUps, recentAlerts] = await Promise.all([
      prisma.task.findMany({
        where: {
          status: { in: ["PENDING", "IN_PROGRESS", "OVERDUE"] },
          dueDate: { lt: now },
        },
      }),
      prisma.followUp.findMany({
        where: {
          status: { in: ["UPCOMING", "OVERDUE"] },
          scheduledAt: { lte: soonThreshold },
        },
      }),
      prisma.notification.findMany({
        where: {
          category: { in: ["TASK_DUE", "FOLLOW_UP"] },
          createdAt: { gte: dedupeSince },
        },
        select: { recipientUserId: true, title: true, entityId: true },
      }),
    ]);

    const recentKeys = new Set(
      recentAlerts.map((n) => `${n.recipientUserId ?? "global"}::${n.entityId ?? ""}::${n.title}`),
    );

    const notificationsToCreate: Array<{
      recipientRole: string;
      recipientUserId: string;
      category: string;
      title: string;
      message: string;
      entityType: string | null;
      entityId: string | null;
    }> = [];

    for (const task of overdueTasks) {
      const title = `Overdue Task: ${task.title}`;
      const entityId = task.entityId ?? task.id;
      const key = `${task.assignedToId}::${entityId}::${title}`;
      if (recentKeys.has(key)) continue;
      recentKeys.add(key);

      notificationsToCreate.push({
        recipientRole: "SALES_EXECUTIVE",
        recipientUserId: task.assignedToId,
        category: "TASK_DUE",
        title,
        message: `Task deadline passed${task.entityName ? ` for ${task.entityName}` : ""}. Complete or update status cleanly.`,
        entityType: task.entityType ?? null,
        entityId,
      });
    }

    for (const fup of dueFollowUps) {
      const isOverdue = fup.scheduledAt.getTime() < now.getTime();
      const title = isOverdue ? `Overdue Follow-Up: ${fup.entityName}` : `Upcoming Follow-Up: ${fup.entityName}`;
      const key = `${fup.assignedToId}::${fup.entityId}::${title}`;
      if (recentKeys.has(key)) continue;
      recentKeys.add(key);

      notificationsToCreate.push({
        recipientRole: "SALES_EXECUTIVE",
        recipientUserId: fup.assignedToId,
        category: "FOLLOW_UP",
        title,
        message: `${fup.channelHint} reminder (${fup.phoneNumber}): ${fup.remarks}`,
        entityType: fup.entityType,
        entityId: fup.entityId,
      });
    }

    if (notificationsToCreate.length > 0) {
      await prisma.notification.createMany({ data: notificationsToCreate });
    }

    return {
      overdueTasksMarked: taskRes.count,
      overdueFollowUpsMarked: fupRes.count,
      notificationsCreated: notificationsToCreate.length,
    };
  },
};
