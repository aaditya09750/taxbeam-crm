import { DEFAULT_BRAND_SETTINGS, DEFAULT_PIPELINE_STAGES, ROLE_DEFAULT_PERMISSIONS } from "@/constants";
import { MOCK_CALLING_CONNECTIONS, MOCK_MANAGED_USERS, MOCK_NOTIFICATIONS } from "@/data";
import { TB_STORAGE_KEYS, apiRequest, isApiDataMode, readStorageJson, writeStorageJson } from "@/lib";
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

export const userSettingsService = {
  async listUsers(): Promise<ManagedUser[]> {
    if (isApiDataMode) {
      return apiRequest<ManagedUser[]>("/api/users");
    }
    return readStorageJson<ManagedUser[]>(TB_STORAGE_KEYS.USERS, MOCK_MANAGED_USERS);
  },

  async createUser(input: { name: string; email: string; phone: string; role: UserRole }): Promise<ManagedUser> {
    if (isApiDataMode) {
      return apiRequest<ManagedUser>("/api/users", {
        method: "POST",
        body: JSON.stringify(input),
      });
    }
    const existing = await this.listUsers();
    const created: ManagedUser = {
      id: `usr-${Date.now()}`,
      name: input.name,
      email: input.email,
      phone: input.phone,
      role: input.role,
      active: true,
      permissions: [...ROLE_DEFAULT_PERMISSIONS[input.role]],
      revokedReason: null,
      revokedAt: null,
      revokedByName: null,
      createdAt: new Date().toISOString(),
    };
    writeStorageJson(TB_STORAGE_KEYS.USERS, [created, ...existing]);
    return created;
  },

  async updateUserRoleAndPermissions(
    userId: string,
    patch: { role?: UserRole; permissions?: ModuleKey[] },
  ): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/users/${userId}/permissions`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      return;
    }
    const existing = await this.listUsers();
    writeStorageJson(
      TB_STORAGE_KEYS.USERS,
      existing.map((user) =>
        user.id === userId
          ? {
              ...user,
              role: patch.role ?? user.role,
              permissions:
                patch.permissions ?? (patch.role ? [...ROLE_DEFAULT_PERMISSIONS[patch.role]] : user.permissions),
            }
          : user,
      ),
    );
  },

  async revokeUser(userId: string, reason: string, actorName = "Aarav Mehta"): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/users/${userId}/revoke`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
      return;
    }
    const existing = await this.listUsers();
    const now = new Date().toISOString();
    writeStorageJson(
      TB_STORAGE_KEYS.USERS,
      existing.map((u) =>
        u.id === userId
          ? {
              ...u,
              active: false,
              revokedReason: reason,
              revokedAt: now,
              revokedByName: actorName,
            }
          : u,
      ),
    );
  },

  async reactivateUser(userId: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/users/${userId}/reactivate`, { method: "POST" });
      return;
    }
    const existing = await this.listUsers();
    writeStorageJson(
      TB_STORAGE_KEYS.USERS,
      existing.map((u) =>
        u.id === userId
          ? {
              ...u,
              active: true,
              revokedReason: null,
              revokedAt: null,
              revokedByName: null,
            }
          : u,
      ),
    );
  },

  async listStages(): Promise<PipelineStage[]> {
    if (isApiDataMode) {
      return apiRequest<PipelineStage[]>("/api/settings/stages");
    }
    return readStorageJson<PipelineStage[]>(TB_STORAGE_KEYS.STAGES, DEFAULT_PIPELINE_STAGES);
  },

  async addStage(stage: Omit<PipelineStage, "id" | "slug" | "order" | "isDefault">): Promise<PipelineStage> {
    if (isApiDataMode) {
      return apiRequest<PipelineStage>("/api/settings/stages", {
        method: "POST",
        body: JSON.stringify(stage),
      });
    }
    const existing = await this.listStages();
    const scoped = existing.filter((s) => s.scope === stage.scope);
    const created: PipelineStage = {
      ...stage,
      id: `stg-${Date.now()}`,
      slug: stage.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      order: scoped.length + 1,
      isDefault: false,
    };
    writeStorageJson(TB_STORAGE_KEYS.STAGES, [...existing, created]);
    return created;
  },

  async updateStage(
    stageId: string,
    patch: Partial<Pick<PipelineStage, "name" | "colorTone" | "notifyOnEntry">>,
  ): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/settings/stages/${stageId}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      return;
    }
    const stages = await this.listStages();
    writeStorageJson(
      TB_STORAGE_KEYS.STAGES,
      stages.map((st) =>
        st.id === stageId
          ? {
              ...st,
              ...patch,
              slug: patch.name ? patch.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") : st.slug,
            }
          : st,
      ),
    );
  },

  async reorderStage(stageId: string, direction: "up" | "down"): Promise<void> {
    if (isApiDataMode) {
      await apiRequest("/api/settings/stages/reorder", {
        method: "POST",
        body: JSON.stringify({ stageId, direction }),
      });
      return;
    }
    const stages = await this.listStages();
    const target = stages.find((s) => s.id === stageId);
    if (!target) return;

    const scoped = stages.filter((s) => s.scope === target.scope).sort((a, b) => a.order - b.order);
    const idx = scoped.findIndex((s) => s.id === stageId);
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= scoped.length) return;

    const a = scoped[idx];
    const b = scoped[swapIdx];
    const orderA = a.order;
    a.order = b.order;
    b.order = orderA;

    const updatedScopedMap = new Map(scoped.map((item) => [item.id, item]));
    writeStorageJson(
      TB_STORAGE_KEYS.STAGES,
      stages.map((st) => updatedScopedMap.get(st.id) ?? st),
    );
  },

  async deleteStage(stageId: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/settings/stages/${stageId}`, { method: "DELETE" });
      return;
    }
    const stages = await this.listStages();
    writeStorageJson(
      TB_STORAGE_KEYS.STAGES,
      stages.filter((s) => s.id !== stageId || s.isDefault || s.isTerminalWon || s.isTerminalLost),
    );
  },

  async listCallingConnections(): Promise<CallingConnection[]> {
    if (isApiDataMode) {
      return apiRequest<CallingConnection[]>("/api/settings/calling");
    }
    return readStorageJson<CallingConnection[]>(TB_STORAGE_KEYS.CALLING_CONNECTIONS, MOCK_CALLING_CONNECTIONS);
  },

  async toggleCallingConnection(provider: CallingProvider): Promise<CallingConnection[]> {
    if (isApiDataMode) {
      return apiRequest<CallingConnection[]>("/api/settings/calling", {
        method: "PATCH",
        body: JSON.stringify({ provider }),
      });
    }
    const list = await this.listCallingConnections();
    const updated = list.map((conn) =>
      conn.provider === provider
        ? {
            ...conn,
            connected: !conn.connected,
            accountEmail: !conn.connected ? "team@taxbeam.com" : null,
            extensionNumber: !conn.connected ? (provider === "ZOOM_PHONE" ? "Ext 204" : "Ext 310") : null,
            lastSyncedAt: !conn.connected ? new Date().toISOString() : null,
          }
        : conn,
    );
    writeStorageJson(TB_STORAGE_KEYS.CALLING_CONNECTIONS, updated);
    return updated;
  },

  async getBranding(): Promise<BrandSettings> {
    if (isApiDataMode) {
      return apiRequest<BrandSettings>("/api/settings/branding");
    }
    return readStorageJson<BrandSettings>(TB_STORAGE_KEYS.BRANDING, DEFAULT_BRAND_SETTINGS);
  },

  async saveBranding(settings: BrandSettings): Promise<BrandSettings> {
    if (isApiDataMode) {
      return apiRequest<BrandSettings>("/api/settings/branding", {
        method: "PATCH",
        body: JSON.stringify(settings),
      });
    }
    writeStorageJson(TB_STORAGE_KEYS.BRANDING, settings);
    return settings;
  },

  async listNotifications(): Promise<AppNotification[]> {
    if (isApiDataMode) {
      return apiRequest<AppNotification[]>("/api/notifications");
    }
    return readStorageJson<AppNotification[]>(TB_STORAGE_KEYS.NOTIFICATIONS, MOCK_NOTIFICATIONS);
  },

  async markNotificationRead(id: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/notifications/${id}/read`, { method: "PATCH" });
      return;
    }
    const all = await this.listNotifications();
    writeStorageJson(
      TB_STORAGE_KEYS.NOTIFICATIONS,
      all.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );
  },

  async markAllNotificationsRead(): Promise<void> {
    if (isApiDataMode) {
      await apiRequest("/api/notifications/read-all", { method: "POST" });
      return;
    }
    const all = await this.listNotifications();
    writeStorageJson(
      TB_STORAGE_KEYS.NOTIFICATIONS,
      all.map((n) => ({ ...n, read: true })),
    );
  },

  async clearAllNotifications(mode: "all" | "read" = "all"): Promise<{ clearedCount: number }> {
    if (isApiDataMode) {
      return apiRequest<{ clearedCount: number }>(`/api/notifications?mode=${mode}`, { method: "DELETE" });
    }
    const all = await this.listNotifications();
    const kept = mode === "read" ? all.filter((n) => !n.read) : [];
    writeStorageJson(TB_STORAGE_KEYS.NOTIFICATIONS, kept);
    return { clearedCount: all.length - kept.length };
  },

  async syncOverdueReminders(): Promise<{
    overdueTasksMarked: number;
    overdueFollowUpsMarked: number;
    notificationsCreated: number;
  }> {
    if (isApiDataMode) {
      return apiRequest("/api/cron/reminders", { method: "POST" });
    }
    return { overdueTasksMarked: 0, overdueFollowUpsMarked: 0, notificationsCreated: 0 };
  },
};
