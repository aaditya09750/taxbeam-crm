import { create } from "zustand";
import type { AuthSessionUser } from "@/types";

interface SessionState {
  user: AuthSessionUser | null;
  hydrated: boolean;
  setUser: (user: AuthSessionUser | null) => void;
  setHydrated: (hydrated: boolean) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  user: null,
  hydrated: false,
  setUser: (user) => set({ user }),
  setHydrated: (hydrated) => set({ hydrated }),
}));
