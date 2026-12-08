export type EntityType = "LEAD" | "CUSTOMER";

export type PriorityLevel = "HIGH" | "MEDIUM" | "LOW";

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
}

export interface SortState {
  key: string;
  direction: "asc" | "desc";
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  message?: string;
}

export type ActivityKind = "CALL" | "NOTE" | "STAGE_CHANGE" | "TASK" | "FOLLOW_UP" | "CONVERSION";

export interface ActivityEntry {
  id: string;
  entityType: EntityType;
  entityId: string;
  kind: ActivityKind;
  title: string;
  description: string;
  actorName: string;
  createdAt: string;
  meta?: Record<string, string | number | boolean>;
}

export interface CalendarEventItem {
  id: string;
  title: string;
  kind: "FOLLOW_UP" | "TASK";
  dateIso: string;
  status: string;
  metaLabel: string;
  entityType: EntityType | null;
  entityId: string | null;
  entityName: string | null;
  assigneeName: string;
  href: string;
}
