import type { ManagedUser } from "@/types";
import { ROLE_DEFAULT_PERMISSIONS } from "@/constants";

export const MOCK_MANAGED_USERS: ManagedUser[] = [
  {
    id: "usr-admin-1",
    name: "Aarav Mehta",
    email: "admin@taxbeam.com",
    phone: "+91 98200 11001",
    role: "SUPER_ADMIN",
    active: true,
    permissions: ROLE_DEFAULT_PERMISSIONS.SUPER_ADMIN,
    createdAt: "2026-11-01T09:00:00Z",
  },
  {
    id: "usr-exec-1",
    name: "Rahul Sharma",
    email: "rahul@taxbeam.com",
    phone: "+91 98200 22002",
    role: "SALES_EXECUTIVE",
    active: true,
    permissions: ROLE_DEFAULT_PERMISSIONS.SALES_EXECUTIVE,
    createdAt: "2026-11-05T10:30:00Z",
  },
  {
    id: "usr-exec-2",
    name: "Priya Nair",
    email: "priya@taxbeam.com",
    phone: "+91 98200 33003",
    role: "SALES_EXECUTIVE",
    active: true,
    permissions: ROLE_DEFAULT_PERMISSIONS.SALES_EXECUTIVE,
    createdAt: "2026-11-10T11:15:00Z",
  },
  {
    id: "usr-cust-1",
    name: "Kiran Patel",
    email: "kiran@pateltraders.in",
    phone: "+91 98201 44004",
    role: "CUSTOMER",
    active: true,
    permissions: ROLE_DEFAULT_PERMISSIONS.CUSTOMER,
    createdAt: "2026-11-18T14:20:00Z",
  },
];
