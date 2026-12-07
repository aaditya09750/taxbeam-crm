import type { EntityType } from "../core/common";
import type { UserRole } from "../rbac";

export type NotificationCategory = "LEAD_ASSIGNED" | "STAGE_CHANGE" | "TASK_DUE" | "FOLLOW_UP" | "PORTAL_UPDATE";

export interface AppNotification {
  id: string;
  recipientRole: UserRole;
  recipientUserId: string;
  category: NotificationCategory;
  title: string;
  message: string;
  read: boolean;
  entityType?: EntityType;
  entityId?: string;
  createdAt: string;
}
