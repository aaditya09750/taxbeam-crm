import { DEMO_AUTH_ACCOUNTS } from "@/data";
import { TB_STORAGE_KEYS, ensureMockDataSeeded, readStorageJson, writeStorageJson } from "@/lib/mockStorage";
import type { AuthSessionUser, LoginPayload, UserRole } from "@/types";

export const authService = {
  getSessionUser(): AuthSessionUser | null {
    return readStorageJson<AuthSessionUser | null>(TB_STORAGE_KEYS.SESSION_USER, null);
  },

  async login(payload: LoginPayload): Promise<AuthSessionUser> {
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

  async switchDemoRole(role: UserRole): Promise<AuthSessionUser> {
    ensureMockDataSeeded();
    const matched = DEMO_AUTH_ACCOUNTS.find((preset) => preset.user.role === role) ?? DEMO_AUTH_ACCOUNTS[0];
    writeStorageJson(TB_STORAGE_KEYS.SESSION_USER, matched.user);
    return matched.user;
  },

  logout(): void {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(TB_STORAGE_KEYS.SESSION_USER);
  },
};
