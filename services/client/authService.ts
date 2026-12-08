import { DEMO_AUTH_ACCOUNTS } from "@/data";
import { apiRequest, isApiDataMode } from "@/lib/apiClient";
import { TB_STORAGE_KEYS, ensureMockDataSeeded, readStorageJson, writeStorageJson } from "@/lib/mockStorage";
import type { AuthSessionUser, LoginPayload, UserRole } from "@/types";

export const authService = {
  getSessionUser(): AuthSessionUser | null {
    if (isApiDataMode) return null;
    return readStorageJson<AuthSessionUser | null>(TB_STORAGE_KEYS.SESSION_USER, null);
  },

  async fetchSessionUser(): Promise<AuthSessionUser | null> {
    if (!isApiDataMode) {
      return this.getSessionUser();
    }
    try {
      return await apiRequest<AuthSessionUser>("/api/auth/me");
    } catch {
      return null;
    }
  },

  async login(payload: LoginPayload): Promise<AuthSessionUser> {
    if (isApiDataMode) {
      return apiRequest<AuthSessionUser>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    }

    ensureMockDataSeeded();
    const matched = DEMO_AUTH_ACCOUNTS.find(
      (preset) => preset.user.email.toLowerCase() === payload.email.trim().toLowerCase(),
    );
    const user: AuthSessionUser = matched
      ? matched.user
      : {
          ...DEMO_AUTH_ACCOUNTS[0].user,
          email: payload.email.trim(),
        };
    writeStorageJson(TB_STORAGE_KEYS.SESSION_USER, user);
    return user;
  },

  async requestForgotPassword(email: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
    }
  },

  async switchDemoRole(role: UserRole): Promise<AuthSessionUser> {
    if (isApiDataMode) {
      const preset = DEMO_AUTH_ACCOUNTS.find((p) => p.user.role === role);
      if (!preset) throw new Error("Demo preset unavailable.");
      return this.login({ email: preset.user.email, password: preset.passwordHint });
    }

    ensureMockDataSeeded();
    const matched = DEMO_AUTH_ACCOUNTS.find((preset) => preset.user.role === role) ?? DEMO_AUTH_ACCOUNTS[0];
    writeStorageJson(TB_STORAGE_KEYS.SESSION_USER, matched.user);
    return matched.user;
  },

  async logout(): Promise<void> {
    if (isApiDataMode) {
      await apiRequest("/api/auth/logout", { method: "POST" }).catch(() => undefined);
      return;
    }
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(TB_STORAGE_KEYS.SESSION_USER);
  },
};
