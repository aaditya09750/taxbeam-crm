"use client";

import { useRouter } from "next/navigation";
import { APP_ROUTES } from "@/constants";
import { toast } from "@/lib";
import { authService } from "@/services";
import { useSessionStore } from "@/stores";
import type { LoginPayload, UserRole } from "@/types";

export function useAuth() {
  const router = useRouter();
  const { user, hydrated, setUser } = useSessionStore();

  const routeByRole = (role: UserRole) => {
    router.push(role === "CUSTOMER" ? APP_ROUTES.PORTAL : APP_ROUTES.DASHBOARD);
  };

  const login = async (payload: LoginPayload) => {
    const loggedInUser = await authService.login(payload);
    setUser(loggedInUser);
    toast.success(`Signed in as ${loggedInUser.name}`);
    routeByRole(loggedInUser.role);
  };

  const quickSwitchRole = async (role: UserRole) => {
    const nextUser = await authService.switchDemoRole(role);
    setUser(nextUser);
    toast.info(`Switched preview to ${nextUser.name}`);
    routeByRole(nextUser.role);
  };

  const logout = () => {
    authService.logout();
    setUser(null);
    router.push(APP_ROUTES.LOGIN);
  };

  return {
    user,
    hydrated,
    login,
    quickSwitchRole,
    logout,
  };
}
