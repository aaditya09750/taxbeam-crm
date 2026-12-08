import { ApiError, prisma, signSessionToken, verifyPassword, type AuthenticatedSession } from "@/lib/server";
import type { AuthSessionUser, ModuleKey, UserRole } from "@/types";
import { toInitials } from "./serializers";

export const authServerService = {
  async loginWithCredentials(
    emailRaw: string,
    passwordRaw: string,
  ): Promise<{
    token: string;
    user: AuthSessionUser;
  }> {
    const email = emailRaw.trim().toLowerCase();
    const userRow = await prisma.user.findUnique({ where: { email } });
    if (!userRow) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email address or password.");
    }

    if (!userRow.active) {
      throw new ApiError(403, "ACCOUNT_SUSPENDED", "This account has been suspended. Contact an administrator.");
    }

    const valid = await verifyPassword(passwordRaw, userRow.passwordHash);
    if (!valid) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email address or password.");
    }

    await prisma.user.update({
      where: { id: userRow.id },
      data: { lastLoginAt: new Date() },
    });

    const role = userRow.role as UserRole;
    const customer =
      role === "CUSTOMER"
        ? await prisma.customer.findFirst({ where: { userId: userRow.id }, select: { id: true } })
        : null;

    const sessionUser: AuthSessionUser = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      role,
      avatarInitials: toInitials(userRow.name),
      permissions: userRow.permissions as ModuleKey[],
      ...(customer ? { customerId: customer.id } : {}),
    };

    const token = await signSessionToken({
      sub: userRow.id,
      role,
      email: userRow.email,
      name: userRow.name,
    });

    return { token, user: sessionUser };
  },

  async buildSessionUser(session: AuthenticatedSession): Promise<AuthSessionUser> {
    const customer =
      session.role === "CUSTOMER"
        ? await prisma.customer.findFirst({ where: { userId: session.id }, select: { id: true } })
        : null;

    return {
      id: session.id,
      name: session.name,
      email: session.email,
      role: session.role,
      avatarInitials: toInitials(session.name),
      permissions: session.permissions,
      ...(customer ? { customerId: customer.id } : {}),
    };
  },
};
