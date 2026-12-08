"use client";

import { useEffect, type ReactNode } from "react";
import { DEMO_AUTH_ACCOUNTS } from "@/data";
import { ensureMockDataSeeded, isApiDataMode } from "@/lib";
import { authService } from "@/services";
import { useSessionStore } from "@/stores";

export function AuthProvider({ children }: { children: ReactNode }) {
  const setUser = useSessionStore((s) => s.setUser);
  const setHydrated = useSessionStore((s) => s.setHydrated);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      if (isApiDataMode) {
        const currentUser = await authService.fetchSessionUser();
        if (!active) return;
        setUser(currentUser);
        setHydrated(true);
      } else {
        ensureMockDataSeeded();
        const sessionUser = authService.getSessionUser();
        if (!active) return;
        setUser(sessionUser ?? DEMO_AUTH_ACCOUNTS[0].user);
        setHydrated(true);
      }
    }

    void hydrateSession();

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    return () => {
      active = false;
    };
  }, [setUser, setHydrated]);

  return <>{children}</>;
}
