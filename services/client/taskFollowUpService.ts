import { MOCK_ACTIVITIES, MOCK_FOLLOW_UPS, MOCK_TASKS } from "@/data";
import { TB_STORAGE_KEYS, apiRequest, isApiDataMode, readStorageJson, writeStorageJson } from "@/lib";
import type { ActivityEntry, FollowUpItem, TaskItem, TaskStatus } from "@/types";

export const taskFollowUpService = {
  async listTasks(): Promise<TaskItem[]> {
    if (isApiDataMode) {
      return apiRequest<TaskItem[]>("/api/tasks");
    }
    return readStorageJson<TaskItem[]>(TB_STORAGE_KEYS.TASKS, MOCK_TASKS);
  },

  async createTask(task: Omit<TaskItem, "id" | "createdAt" | "completedAt" | "status">): Promise<TaskItem> {
    if (isApiDataMode) {
      return apiRequest<TaskItem>("/api/tasks", {
        method: "POST",
        body: JSON.stringify(task),
      });
    }
    const tasks = await this.listTasks();
    const created: TaskItem = {
      ...task,
      id: `task-${Date.now()}`,
      status: "PENDING",
      completedAt: null,
      createdAt: new Date().toISOString(),
    };
    writeStorageJson(TB_STORAGE_KEYS.TASKS, [created, ...tasks]);
    return created;
  },

  async updateTaskStatus(taskId: string, status: TaskStatus): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      return;
    }
    const tasks = await this.listTasks();
    const now = new Date().toISOString();
    writeStorageJson(
      TB_STORAGE_KEYS.TASKS,
      tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status,
              completedAt: status === "COMPLETED" ? now : null,
            }
          : task,
      ),
    );
  },

  async deleteTask(taskId: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/tasks/${taskId}`, { method: "DELETE" });
      return;
    }
    const tasks = await this.listTasks();
    writeStorageJson(
      TB_STORAGE_KEYS.TASKS,
      tasks.filter((t) => t.id !== taskId),
    );
  },

  async listFollowUps(): Promise<FollowUpItem[]> {
    if (isApiDataMode) {
      return apiRequest<FollowUpItem[]>("/api/follow-ups");
    }
    return readStorageJson<FollowUpItem[]>(TB_STORAGE_KEYS.FOLLOW_UPS, MOCK_FOLLOW_UPS);
  },

  async createFollowUp(fup: Omit<FollowUpItem, "id" | "createdAt" | "completedAt" | "status">): Promise<FollowUpItem> {
    if (isApiDataMode) {
      return apiRequest<FollowUpItem>("/api/follow-ups", {
        method: "POST",
        body: JSON.stringify(fup),
      });
    }
    const items = await this.listFollowUps();
    const created: FollowUpItem = {
      ...fup,
      id: `fup-${Date.now()}`,
      status: "UPCOMING",
      completedAt: null,
      createdAt: new Date().toISOString(),
    };
    writeStorageJson(TB_STORAGE_KEYS.FOLLOW_UPS, [created, ...items]);
    return created;
  },

  async completeFollowUp(
    followUpId: string,
    input: { outcomeNote: string; nextScheduledAt?: string; nextRemarks?: string },
    actorName = "Sales Executive",
  ): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/follow-ups/${followUpId}/complete`, {
        method: "POST",
        body: JSON.stringify(input),
      });
      return;
    }
    const items = await this.listFollowUps();
    const target = items.find((item) => item.id === followUpId);
    if (!target) return;

    const now = new Date().toISOString();
    const updated = items.map((item) =>
      item.id === followUpId
        ? {
            ...item,
            status: "COMPLETED" as const,
            outcomeNote: input.outcomeNote,
            completedAt: now,
          }
        : item,
    );

    if (input.nextScheduledAt?.trim()) {
      const chained: FollowUpItem = {
        id: `fup-${Date.now()}`,
        entityType: target.entityType,
        entityId: target.entityId,
        entityName: target.entityName,
        phoneNumber: target.phoneNumber,
        scheduledAt: new Date(input.nextScheduledAt).toISOString(),
        status: "UPCOMING",
        remarks: input.nextRemarks?.trim() || `Follow-up chained from: ${input.outcomeNote}`,
        assignedToId: target.assignedToId,
        assignedToName: target.assignedToName,
        channelHint: target.channelHint,
        completedAt: null,
        createdAt: now,
      };
      writeStorageJson(TB_STORAGE_KEYS.FOLLOW_UPS, [chained, ...updated]);
    } else {
      writeStorageJson(TB_STORAGE_KEYS.FOLLOW_UPS, updated);
    }

    const activities = readStorageJson<ActivityEntry[]>(TB_STORAGE_KEYS.ACTIVITIES, MOCK_ACTIVITIES);
    writeStorageJson(TB_STORAGE_KEYS.ACTIVITIES, [
      {
        id: `act-${Date.now()}`,
        entityType: target.entityType,
        entityId: target.entityId,
        kind: "FOLLOW_UP",
        title: "Follow-Up Completed",
        description: input.outcomeNote,
        actorName,
        createdAt: now,
      },
      ...activities,
    ]);
  },

  async rescheduleFollowUp(followUpId: string, nextScheduledAt: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/follow-ups/${followUpId}/reschedule`, {
        method: "PATCH",
        body: JSON.stringify({ nextScheduledAt }),
      });
      return;
    }
    const items = await this.listFollowUps();
    writeStorageJson(
      TB_STORAGE_KEYS.FOLLOW_UPS,
      items.map((item) =>
        item.id === followUpId
          ? {
              ...item,
              scheduledAt: new Date(nextScheduledAt).toISOString(),
              status: "UPCOMING",
            }
          : item,
      ),
    );
  },

  async updateFollowUp(
    followUpId: string,
    patch: { remarks?: string; channelHint?: FollowUpItem["channelHint"]; assignedToId?: string },
  ): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/follow-ups/${followUpId}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      return;
    }
    const items = await this.listFollowUps();
    writeStorageJson(
      TB_STORAGE_KEYS.FOLLOW_UPS,
      items.map((item) => (item.id === followUpId ? { ...item, ...patch } : item)),
    );
  },

  async deleteFollowUp(followUpId: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/follow-ups/${followUpId}`, { method: "DELETE" });
      return;
    }
    const items = await this.listFollowUps();
    writeStorageJson(
      TB_STORAGE_KEYS.FOLLOW_UPS,
      items.filter((item) => item.id !== followUpId),
    );
  },
};
