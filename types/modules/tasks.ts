import type { EntityType, PriorityLevel } from "../core/common";

export type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "OVERDUE";

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  priority: PriorityLevel;
  status: TaskStatus;
  dueDate: string;
  entityType: EntityType | null;
  entityId: string | null;
  entityName: string | null;
  assignedToId: string;
  assignedToName: string;
  createdByName: string;
  completedAt: string | null;
  createdAt: string;
}
