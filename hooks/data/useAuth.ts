"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { APP_ROUTES } from "@/constants";
import { toast } from "@/lib";
import { authService } from "@/services";
import { useSessionStore } from "@/stores";
import type { LoginPayload, UserRole } from "@/types";

export function useAuth() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, hydrated, setUser } = useSessionStore();

  const routeByRole = (role: UserRole) => {
    router.push(role === "CUSTOMER" ? APP_ROUTES.PORTAL : APP_ROUTES.DASHBOARD);
  };

  const login = async (payload: LoginPayload) => {
    const loggedInUser = await authService.login(payload);
    setUser(loggedInUser);
    queryClient.clear();
    toast.success(`Signed in as ${loggedInUser.name}`);
    routeByRole(loggedInUser.role);
  };

  const quickSwitchRole = async (role: UserRole) => {
    const nextUser = await authService.switchDemoRole(role);
    setUser(nextUser);
    queryClient.clear();
    toast.info(`Switched preview to ${nextUser.name}`);
    routeByRole(nextUser.role);
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
    queryClient.clear();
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
