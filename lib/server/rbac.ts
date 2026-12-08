import type { Prisma } from "@prisma/client";
import type { NextRequest } from "next/server";
import { ApiError } from "./apiResponse";
import { prisma } from "./prisma";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./session";
import type { ModuleKey, UserRole } from "@/types";

export interface AuthenticatedSession {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  permissions: ModuleKey[];
}

export async function requireSession(req: NextRequest): Promise<AuthenticatedSession> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const claims = await verifySessionToken(token);
  if (!claims) {
    throw new ApiError(401, "UNAUTHORIZED", "Authentication required. Please sign in.");
  }

  const user = await prisma.user.findUnique({
    where: { id: claims.sub },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      active: true,
      permissions: true,
    },
  });

  if (!user) {
    throw new ApiError(401, "UNAUTHORIZED", "Account session is no longer valid.");
  }

  if (!user.active) {
    throw new ApiError(403, "ACCOUNT_SUSPENDED", "This account has been suspended. Contact an administrator.");
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role as UserRole,
    permissions: user.permissions as ModuleKey[],
  };
}

export function requireRoles(session: AuthenticatedSession, allowed: UserRole[]): void {
  if (!allowed.includes(session.role)) {
    throw new ApiError(403, "FORBIDDEN", "You do not have role permission for this action.");
  }
}

export function requireCrmStaff(session: AuthenticatedSession, moduleKey?: ModuleKey): void {
  if (session.role === "CUSTOMER") {
    throw new ApiError(403, "FORBIDDEN", "Customer Portal accounts cannot access internal CRM APIs.");
  }
  if (session.role === "SUPER_ADMIN") {
    return;
  }
  if (moduleKey && !session.permissions.includes(moduleKey)) {
    throw new ApiError(403, "FORBIDDEN", `Missing module access permission: ${moduleKey}`);
  }
}

export function assertLeadScopeAccess(
  session: AuthenticatedSession,
  lead: { assignedToId: string | null },
): void {
  if (session.role === "SUPER_ADMIN") return;
  if (session.role !== "SALES_EXECUTIVE") {
    throw new ApiError(403, "FORBIDDEN", "Access denied.");
  }
  if (lead.assignedToId && lead.assignedToId !== session.id) {
    throw new ApiError(403, "FORBIDDEN", "You can only access leads assigned to you or in the unassigned queue.");
  }
}

export function buildLeadScopeWhere(
  session: Pick<AuthenticatedSession, "id" | "role">,
): Prisma.LeadWhereInput {
  // Prisma MongoDB `{ field: null }` misses documents where optional nullable fields are unset (`isSet: false`).
  const notMerged: Prisma.LeadWhereInput = {
    OR: [{ mergedIntoLeadId: null }, { mergedIntoLeadId: { isSet: false } }],
  };
  if (session.role === "SUPER_ADMIN") {
    return notMerged;
  }
  return {
    AND: [
      notMerged,
      {
        OR: [
          { assignedToId: session.id },
          { assignedToId: null },
          { assignedToId: { isSet: false } },
        ],
      },
    ],
  };
}
