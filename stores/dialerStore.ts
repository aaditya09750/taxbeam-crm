import { create } from "zustand";
import type { CallingProvider, EntityType } from "@/types";

export interface ActiveCallSession {
  entityType: EntityType;
  entityId: string;
  entityName: string;
  phoneNumber: string;
  provider: CallingProvider;
  startedAt: number;
  notesOpen: boolean;
}

interface DialerState {
  activeCall: ActiveCallSession | null;
  startCall: (call: Omit<ActiveCallSession, "startedAt" | "notesOpen">) => void;
  openNotesModal: () => void;
  endCall: () => void;
}

export const useDialerStore = create<DialerState>((set) => ({
  activeCall: null,
  startCall: (call) =>
    set({
      activeCall: {
        ...call,
        startedAt: Date.now(),
        notesOpen: false,
      },
    }),
  openNotesModal: () =>
    set((state) => ({
      activeCall: state.activeCall ? { ...state.activeCall, notesOpen: true } : null,
    })),
  endCall: () => set({ activeCall: null }),
}));
