import type { ModuleKey, UserRole } from "./rbac";

export interface AuthSessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarInitials: string;
  permissions: ModuleKey[];
  customerId?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}
