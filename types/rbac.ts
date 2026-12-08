export type UserRole = "SUPER_ADMIN" | "SALES_EXECUTIVE" | "CUSTOMER";

export type ModuleKey =
  | "dashboard"
  | "leads"
  | "pipeline"
  | "customers"
  | "calls"
  | "tasks"
  | "follow-ups"
  | "calendar"
  | "notifications"
  | "reports"
  | "users"
  | "settings"
  | "portal";

export interface NavChildConfig {
  label: string;
  href: string;
  roles: UserRole[];
}

export interface NavItemConfig {
  id: ModuleKey;
  label: string;
  href: string;
  icon: string;
  group: "CORE" | "MANAGEMENT" | "WORKSPACE" | "PORTAL";
  roles: UserRole[];
  badgeKey?: "pendingTasks" | "overdueFollowUps" | "unreadNotifications" | "missedCalls";
  children?: NavChildConfig[];
}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  active: boolean;
  permissions: ModuleKey[];
  revokedReason?: string | null;
  revokedAt?: string | null;
  revokedByName?: string | null;
  createdAt: string;
}
