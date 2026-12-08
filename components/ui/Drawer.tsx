"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useBodyScrollLock } from "@/hooks";
import { Icon } from "./Icon";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerActions?: ReactNode;
  children: ReactNode;
}

const emptySubscribe = () => () => {};

export function Drawer({ open, onClose, title, subtitle, headerActions, children }: DrawerProps) {
  useBodyScrollLock(open);
  const dialogRef = useRef<HTMLDivElement>(null);
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const dialogs = document.querySelectorAll('[role="dialog"]');
      if (dialogs.length > 0 && dialogs[dialogs.length - 1] === dialogRef.current) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open || !isClient) return null;

  return createPortal(
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 flex justify-end bg-ink/30 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tb-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full md:w-[540px] lg:w-[620px] flex-col border-l border-line bg-surface shadow-[var(--shadow-float)]">
        <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0 flex-1">
            <h2 id="tb-drawer-title" className="text-lg sm:text-xl font-medium tracking-tight text-ink truncate">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs sm:text-sm text-muted truncate">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close details panel"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-muted text-ink-soft transition-colors hover:bg-lime hover:text-ink"
            >
              <Icon name="close" size={18} />
            </button>
          </div>
        </div>
        <div className="scrollbar-thin overscroll-contain flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
