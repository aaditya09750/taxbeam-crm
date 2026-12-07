import type { AuthSessionUser } from "@/types";
import { ROLE_DEFAULT_PERMISSIONS } from "@/constants";

export interface DemoAccountPreset {
  user: AuthSessionUser;
  passwordHint: string;
  description: string;
}

export const DEMO_AUTH_ACCOUNTS: DemoAccountPreset[] = [
  {
    user: {
      id: "usr-admin-1",
      name: "Aarav Mehta",
      email: "admin@taxbeam.com",
      role: "SUPER_ADMIN",
      avatarInitials: "AM",
      permissions: ROLE_DEFAULT_PERMISSIONS.SUPER_ADMIN,
    },
    passwordHint: "Admin@123",
    description: "Full platform control, team setup, pipeline builder, calling connections & reports.",
  },
  {
    user: {
      id: "usr-exec-1",
      name: "Rahul Sharma",
      email: "rahul@taxbeam.com",
      role: "SALES_EXECUTIVE",
      avatarInitials: "RS",
      permissions: ROLE_DEFAULT_PERMISSIONS.SALES_EXECUTIVE,
    },
    passwordHint: "Sales@123",
    description: "Assigned leads & customers, click-to-call dialer, tasks, follow-ups & pipeline.",
  },
  {
    user: {
      id: "usr-cust-1",
      name: "Kiran Patel",
      email: "kiran@pateltraders.in",
      role: "CUSTOMER",
      avatarInitials: "KP",
      permissions: ROLE_DEFAULT_PERMISSIONS.CUSTOMER,
      customerId: "cust-001",
    },
    passwordHint: "Client@123",
    description: "Private Customer Portal showing business profile, service milestones & status updates.",
  },
];
