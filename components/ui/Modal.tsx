"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useBodyScrollLock } from "@/hooks";
import { cn } from "@/lib";
import { Icon } from "./Icon";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}

const SIZE_CLASSES = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-2xl",
} as const;

const emptySubscribe = () => () => {};

export function Modal({ open, onClose, title, subtitle, size = "md", children }: ModalProps) {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-3 sm:p-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tb-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "flex max-h-[90svh] w-full flex-col overflow-hidden rounded-[22px] sm:rounded-[26px] border border-line-strong bg-surface shadow-[var(--shadow-float)]",
          SIZE_CLASSES[size],
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 pt-5 pb-4 sm:px-7 sm:pt-6">
          <div className="min-w-0">
            <h2 id="tb-modal-title" className="text-lg sm:text-xl font-medium tracking-tight text-ink">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-xs sm:text-sm text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-muted text-ink-soft transition-colors hover:bg-lime hover:text-ink"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="scrollbar-thin overscroll-contain flex-1 min-h-0 overflow-y-auto px-5 py-4 sm:px-7 sm:py-5">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
