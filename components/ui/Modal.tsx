"use client";

import type { ReactNode } from "react";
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

export function Modal({ open, onClose, title, subtitle, size = "md", children }: ModalProps) {
  useBodyScrollLock(open);

  if (!open) return null;

  return (
    <div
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
          "scrollbar-thin overscroll-contain w-full max-h-[90svh] overflow-y-auto rounded-[22px] sm:rounded-[26px] border border-line-strong bg-surface p-5 sm:p-7 shadow-[var(--shadow-float)]",
          SIZE_CLASSES[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-line">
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
        <div className="pt-5">{children}</div>
      </div>
    </div>
  );
}
