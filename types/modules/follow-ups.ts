import type { EntityType } from "../core/common";

export type FollowUpStatus = "UPCOMING" | "OVERDUE" | "COMPLETED" | "CANCELLED";

export interface FollowUpItem {
  id: string;
  entityType: EntityType;
  entityId: string;
  entityName: string;
  phoneNumber: string;
  scheduledAt: string;
  status: FollowUpStatus;
  remarks: string;
  outcomeNote?: string;
  assignedToId: string;
  assignedToName: string;
  channelHint: "CALL" | "EMAIL" | "MEETING";
  completedAt: string | null;
  createdAt: string;
}
