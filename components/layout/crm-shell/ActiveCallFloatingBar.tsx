"use client";

import { useEffect, useState } from "react";
import { CALLING_PROVIDER_LABELS } from "@/constants";
import { formatDuration } from "@/lib";
import { useDialerStore } from "@/stores";
import { Button, Icon } from "@/components/ui";

export function ActiveCallFloatingBar() {
  const { activeCall, openNotesModal, endCall } = useDialerStore();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!activeCall) {
      setElapsed(0);
      return;
    }
    const timer = setInterval(() => {
      setElapsed(Math.max(0, Math.floor((Date.now() - activeCall.startedAt) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeCall]);

  if (!activeCall || activeCall.notesOpen) return null;

  return (
    <div className="fixed inset-x-3 bottom-3 z-40 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[400px]">
      <div className="flex items-center justify-between gap-3 rounded-full border border-forest/25 bg-forest px-4 py-2.5 text-white shadow-[var(--shadow-float)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="size-2.5 shrink-0 animate-pulse rounded-full bg-lime" />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-white">
              {activeCall.entityName} • {CALLING_PROVIDER_LABELS[activeCall.provider]}
            </p>
            <p className="text-[11px] text-lime tabular-metrics">
              {activeCall.phoneNumber} • {formatDuration(elapsed)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button size="sm" variant="lime" onClick={openNotesModal}>
            <span>Log Notes</span>
          </Button>
          <button
            type="button"
            onClick={endCall}
            aria-label="End call"
            className="grid size-9 place-items-center rounded-full bg-danger text-white hover:opacity-90"
          >
            <Icon name="phone-off" size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
