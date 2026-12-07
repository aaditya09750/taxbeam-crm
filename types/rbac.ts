export type UserRole = "SUPER_ADMIN" | "SALES_EXECUTIVE" | "CUSTOMER";

export type ModuleKey =
  | "dashboard"
  | "leads"
  | "pipeline"
  | "customers"
  | "calls"
  | "tasks"
  | "follow-ups"
  | "notifications"
  | "reports"
  | "settings"
  | "portal";

export interface NavItemConfig {
  id: ModuleKey;
  label: string;
  href: string;
  icon: string;
  group: "CORE" | "MANAGEMENT" | "WORKSPACE" | "PORTAL";
  roles: UserRole[];
  badgeKey?: "pendingTasks" | "overdueFollowUps" | "unreadNotifications";
}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  active: boolean;
  permissions: ModuleKey[];
  createdAt: string;
}
