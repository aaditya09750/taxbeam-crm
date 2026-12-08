import { DEFAULT_BRAND_SETTINGS, ROLE_DEFAULT_PERMISSIONS } from "@/constants";
import {
  ApiError,
  assertValidObjectId,
  hashPassword,
  prisma,
  slugifyText,
  type AuthenticatedSession,
} from "@/lib/server";
import type {
  AppNotification,
  BrandSettings,
  CallingConnection,
  CallingProvider,
  ManagedUser,
  ModuleKey,
  PipelineStage,
  UserRole,
} from "@/types";
import { serializeCallingConnection, serializeNotification, serializeStage, serializeUser } from "./serializers";

export const userSettingsServerService = {
  async listUsers(session?: AuthenticatedSession): Promise<ManagedUser[]> {
    const isAdmin = !session || session.role === "SUPER_ADMIN";
    const rows = await prisma.user.findMany({
      where: isAdmin ? undefined : { active: true, role: { in: ["SUPER_ADMIN", "SALES_EXECUTIVE"] } },
      orderBy: [{ createdAt: "asc" }, { name: "asc" }],
    });
    return rows.map((row) => {
      const dto = serializeUser(row);
      if (isAdmin) return dto;
      return {
        ...dto,
        phone: "",
        permissions: [],
        revokedReason: null,
        revokedAt: null,
        revokedByName: null,
      };
    });
  },

  async createUser(input: {
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    temporaryPassword?: string;
  }): Promise<ManagedUser> {
    const email = input.email.trim().toLowerCase();
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      throw new ApiError(409, "EMAIL_EXISTS", `User with email "${email}" already exists.`);
    }
    const passwordHash = await hashPassword(input.temporaryPassword || "TaxBeam@2026");
    const row = await prisma.user.create({
      data: {
        name: input.name.trim(),
        email,
        phone: input.phone.trim(),
        passwordHash,
        role: input.role,
        active: true,
        permissions: [...ROLE_DEFAULT_PERMISSIONS[input.role]],
      },
    });
    return serializeUser(row);
  },

  async updateUserPermissions(
    userIdRaw: string,
    patch: { role?: UserRole; permissions?: ModuleKey[] },
  ): Promise<ManagedUser> {
    const id = assertValidObjectId(userIdRaw, "User");
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "NOT_FOUND", "User account not found.");

    const nextRole = patch.role ?? (existing.role as UserRole);
    const nextPermissions =
      patch.permissions ?? (patch.role ? [...ROLE_DEFAULT_PERMISSIONS[patch.role]] : existing.permissions);

    const updated = await prisma.user.update({
      where: { id },
      data: {
        role: nextRole,
        permissions: nextPermissions,
      },
    });
    return serializeUser(updated);
  },

  async revokeUser(session: AuthenticatedSession, userIdRaw: string, reason: string): Promise<ManagedUser> {
    const id = assertValidObjectId(userIdRaw, "User");
    if (id === session.id) {
      throw new ApiError(400, "SELF_REVOKE_DENIED", "You cannot revoke your own active administrator account.");
    }
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, "NOT_FOUND", "User account not found.");

    if (target.role === "SUPER_ADMIN" && target.active) {
      const adminCount = await prisma.user.count({ where: { role: "SUPER_ADMIN", active: true } });
      if (adminCount <= 1) {
        throw new ApiError(400, "LAST_ADMIN", "Cannot suspend the last active Super Administrator.");
      }
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        active: false,
        revokedReason: reason.trim(),
        revokedAt: new Date(),
        revokedByName: session.name,
      },
    });
    return serializeUser(updated);
  },

  async reactivateUser(userIdRaw: string): Promise<ManagedUser> {
    const id = assertValidObjectId(userIdRaw, "User");
    const updated = await prisma.user.update({
      where: { id },
      data: {
        active: true,
        revokedReason: null,
        revokedAt: null,
        revokedByName: null,
      },
    });
    return serializeUser(updated);
  },

  async listStages(): Promise<PipelineStage[]> {
    const rows = await prisma.pipelineStage.findMany({ orderBy: [{ scope: "asc" }, { order: "asc" }] });
    return rows.map(serializeStage);
  },

  async addStage(input: {
    name: string;
    scope: "LEAD" | "CUSTOMER";
    colorTone: PipelineStage["colorTone"];
    notifyOnEntry: boolean;
  }): Promise<PipelineStage> {
    const slug = slugifyText(input.name) || `stage-${Date.now()}`;
    const existing = await prisma.pipelineStage.findUnique({
      where: { scope_slug: { scope: input.scope, slug } },
    });
    if (existing) {
      throw new ApiError(409, "DUPLICATE_STAGE", `Stage "${input.name}" already exists in ${input.scope}.`);
    }
    const count = await prisma.pipelineStage.count({ where: { scope: input.scope } });
    const row = await prisma.pipelineStage.create({
      data: {
        scope: input.scope,
        name: input.name.trim(),
        slug,
        order: count + 1,
        colorTone: input.colorTone,
        isDefault: false,
        notifyOnEntry: input.notifyOnEntry,
      },
    });
    return serializeStage(row);
  },

  async updateStage(
    stageIdRaw: string,
    patch: Partial<Pick<PipelineStage, "name" | "colorTone" | "notifyOnEntry">>,
  ): Promise<PipelineStage> {
    const id = assertValidObjectId(stageIdRaw, "Stage");
    const existing = await prisma.pipelineStage.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "NOT_FOUND", "Pipeline stage not found.");

    const updated = await prisma.pipelineStage.update({
      where: { id },
      data: {
        ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
        ...(patch.colorTone !== undefined ? { colorTone: patch.colorTone } : {}),
        ...(patch.notifyOnEntry !== undefined ? { notifyOnEntry: patch.notifyOnEntry } : {}),
      },
    });
    return serializeStage(updated);
  },

  async reorderStage(stageIdRaw: string, direction: "up" | "down"): Promise<void> {
    const id = assertValidObjectId(stageIdRaw, "Stage");
    const target = await prisma.pipelineStage.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, "NOT_FOUND", "Pipeline stage not found.");

    const scoped = await prisma.pipelineStage.findMany({
      where: { scope: target.scope },
      orderBy: { order: "asc" },
    });
    const idx = scoped.findIndex((s) => s.id === id);
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= scoped.length) return;

    const a = scoped[idx];
    const b = scoped[swapIdx];
    await Promise.all([
      prisma.pipelineStage.update({ where: { id: a.id }, data: { order: b.order } }),
      prisma.pipelineStage.update({ where: { id: b.id }, data: { order: a.order } }),
    ]);
  },

  async deleteStage(stageIdRaw: string): Promise<void> {
    const id = assertValidObjectId(stageIdRaw, "Stage");
    const target = await prisma.pipelineStage.findUnique({ where: { id } });
    if (!target) return;
    if (target.isDefault || target.isTerminalWon || target.isTerminalLost) {
      throw new ApiError(400, "SYSTEM_STAGE_LOCKED", "Default and terminal stages cannot be deleted.");
    }
    const usedLeads = await prisma.lead.count({ where: { stageId: id } });
    const usedCusts = await prisma.customer.count({ where: { customerStageId: id } });
    if (usedLeads > 0 || usedCusts > 0) {
      throw new ApiError(
        409,
        "STAGE_IN_USE",
        "Reassign active leads or customers before deleting this pipeline stage.",
      );
    }
    await prisma.pipelineStage.delete({ where: { id } });
  },

  async listCallingConnections(): Promise<CallingConnection[]> {
    const rows = await prisma.callingConnection.findMany({ orderBy: { provider: "asc" } });
    return rows.map(serializeCallingConnection);
  },

  async toggleCallingConnection(provider: CallingProvider): Promise<CallingConnection[]> {
    const current = await prisma.callingConnection.findUnique({ where: { provider } });
    if (!current) throw new ApiError(404, "NOT_FOUND", `Provider ${provider} not configured.`);

    const nextConnected = !current.connected;
    await prisma.callingConnection.update({
      where: { provider },
      data: {
        connected: nextConnected,
        accountEmail: nextConnected ? current.accountEmail || "team@taxbeam.com" : null,
        extensionNumber: nextConnected
          ? current.extensionNumber || (provider === "ZOOM_PHONE" ? "Ext 204" : "Ext 310")
          : null,
        lastSyncedAt: nextConnected ? new Date() : current.lastSyncedAt,
      },
    });
    return this.listCallingConnections();
  },

  async getBranding(): Promise<BrandSettings> {
    const row = await prisma.brandSettings.findUnique({ where: { key: "default" } });
    if (!row) return DEFAULT_BRAND_SETTINGS;
    return {
      companyName: row.companyName,
      portalSubtitle: row.portalSubtitle,
      customDomain: row.customDomain,
      logoUrl: row.logoUrl,
      primaryAccentHex: row.primaryAccentHex,
      pwaEnabled: row.pwaEnabled,
    };
  },

  async saveBranding(settings: BrandSettings): Promise<BrandSettings> {
    const saved = await prisma.brandSettings.upsert({
      where: { key: "default" },
      update: {
        companyName: settings.companyName.trim(),
        portalSubtitle: settings.portalSubtitle.trim(),
        customDomain: settings.customDomain.trim(),
        logoUrl: settings.logoUrl,
        primaryAccentHex: settings.primaryAccentHex,
        pwaEnabled: settings.pwaEnabled,
      },
      create: {
        key: "default",
        companyName: settings.companyName.trim(),
        portalSubtitle: settings.portalSubtitle.trim(),
        customDomain: settings.customDomain.trim(),
        logoUrl: settings.logoUrl,
        primaryAccentHex: settings.primaryAccentHex,
        pwaEnabled: settings.pwaEnabled,
      },
    });
    return {
      companyName: saved.companyName,
      portalSubtitle: saved.portalSubtitle,
      customDomain: saved.customDomain,
      logoUrl: saved.logoUrl,
      primaryAccentHex: saved.primaryAccentHex,
      pwaEnabled: saved.pwaEnabled,
    };
  },

  async listNotifications(session: AuthenticatedSession): Promise<AppNotification[]> {
    const rows = await fetchVisibleNotificationRows(session);
    return rows.slice(0, 60).map((row) => serializeNotification(row, session.id));
  },

  async markNotificationRead(session: AuthenticatedSession, idRaw: string): Promise<void> {
    const id = assertValidObjectId(idRaw, "Notification");
    const note = await prisma.notification.findUnique({ where: { id } });
    if (!note) return;

    const isDirectOwner = note.recipientUserId === session.id;
    const isRoleBroadcastForSession = !note.recipientUserId && note.recipientRole === session.role;
    if (session.role !== "SUPER_ADMIN" && !isDirectOwner && !isRoleBroadcastForSession) {
      throw new ApiError(403, "FORBIDDEN", "Cannot modify another user's notification.");
    }

    if (isDirectOwner) {
      if (!note.read) {
        await prisma.notification.update({ where: { id }, data: { read: true } });
      }
      return;
    }

    const nextReadBy = appendUniqueUserId(note.readByUserIds, session.id);
    if (nextReadBy.length !== (note.readByUserIds ?? []).length) {
      await prisma.notification.update({ where: { id }, data: { readByUserIds: nextReadBy } });
    }
  },

  async markAllNotificationsRead(session: AuthenticatedSession): Promise<void> {
    await prisma.notification.updateMany({
      where: { recipientUserId: session.id, read: false },
      data: { read: true },
    });

    const visibleRows = await fetchVisibleNotificationRows(session);
    const sharedUnread = visibleRows.filter(
      (row) => row.recipientUserId !== session.id && !isNotificationReadForUser(row, session.id),
    );

    if (sharedUnread.length > 0) {
      await Promise.all(
        sharedUnread.map((row) =>
          prisma.notification.update({
            where: { id: row.id },
            data: { readByUserIds: appendUniqueUserId(row.readByUserIds, session.id) },
          }),
        ),
      );
    }
  },

  async clearAllNotifications(
    session: AuthenticatedSession,
    mode: "all" | "read" = "all",
  ): Promise<{ clearedCount: number }> {
    const visibleRows = await fetchVisibleNotificationRows(session);
    const targetRows =
      mode === "read" ? visibleRows.filter((row) => isNotificationReadForUser(row, session.id)) : visibleRows;

    if (targetRows.length === 0) {
      return { clearedCount: 0 };
    }

    const ownedIds: string[] = [];
    const sharedRows: typeof targetRows = [];

    for (const row of targetRows) {
      if (row.recipientUserId === session.id) {
        ownedIds.push(row.id);
      } else {
        sharedRows.push(row);
      }
    }

    const ops: Promise<unknown>[] = [];
    if (ownedIds.length > 0) {
      ops.push(prisma.notification.deleteMany({ where: { id: { in: ownedIds } } }));
    }

    for (const row of sharedRows) {
      const nextDismissed = appendUniqueUserId(row.dismissedByUserIds, session.id);
      if (nextDismissed.length !== (row.dismissedByUserIds ?? []).length) {
        ops.push(
          prisma.notification.update({
            where: { id: row.id },
            data: { dismissedByUserIds: nextDismissed },
          }),
        );
      }
    }

    await Promise.all(ops);
    return { clearedCount: targetRows.length };
  },
};

function appendUniqueUserId(list: string[] | undefined | null, userId: string): string[] {
  const current = Array.isArray(list) ? list : [];
  return current.includes(userId) ? current : [...current, userId];
}

function isNotificationReadForUser(row: { read: boolean; readByUserIds?: string[] | null }, userId: string): boolean {
  return Boolean(row.read) || (Array.isArray(row.readByUserIds) && row.readByUserIds.includes(userId));
}

async function fetchVisibleNotificationRows(session: AuthenticatedSession) {
  const where =
    session.role === "SUPER_ADMIN"
      ? {}
      : {
          OR: [
            { recipientUserId: session.id },
            {
              AND: [
                { recipientRole: session.role },
                { OR: [{ recipientUserId: null }, { recipientUserId: { isSet: false } }] },
              ],
            },
          ],
        };

  const rows = await prisma.notification.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 150,
  });

  return rows.filter((row) => !Array.isArray(row.dismissedByUserIds) || !row.dismissedByUserIds.includes(session.id));
}
