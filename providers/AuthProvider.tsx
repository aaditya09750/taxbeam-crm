"use client";

import { useEffect, type ReactNode } from "react";
import { DEMO_AUTH_ACCOUNTS } from "@/data";
import { ensureMockDataSeeded } from "@/lib";
import { authService } from "@/services";
import { useSessionStore } from "@/stores";

export function AuthProvider({ children }: { children: ReactNode }) {
  const setUser = useSessionStore((s) => s.setUser);
  const setHydrated = useSessionStore((s) => s.setHydrated);

  useEffect(() => {
    ensureMockDataSeeded();
    const sessionUser = authService.getSessionUser();
    setUser(sessionUser ?? DEMO_AUTH_ACCOUNTS[0].user);
    setHydrated(true);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, [setUser, setHydrated]);

  return <>{children}</>;
}
