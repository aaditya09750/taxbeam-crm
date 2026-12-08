import type { ModuleKey, UserRole } from "@/types";

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Administrator",
  SALES_EXECUTIVE: "Sales Executive",
  CUSTOMER: "Customer",
};

export const ROLE_DEFAULT_PERMISSIONS: Record<UserRole, ModuleKey[]> = {
  SUPER_ADMIN: [
    "dashboard",
    "leads",
    "pipeline",
    "customers",
    "calls",
    "tasks",
    "follow-ups",
    "calendar",
    "notifications",
    "reports",
    "users",
    "settings",
  ],
  SALES_EXECUTIVE: [
    "dashboard",
    "leads",
    "pipeline",
    "customers",
    "calls",
    "tasks",
    "follow-ups",
    "calendar",
    "notifications",
  ],
  CUSTOMER: ["portal"],
};
