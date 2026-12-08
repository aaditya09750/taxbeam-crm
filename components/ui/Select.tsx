"use client";

import { useRef, useState } from "react";
import { useDismiss } from "@/hooks";
import { cn } from "@/lib";
import type { SelectOption } from "@/types";
import { Icon } from "./Icon";

interface SelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  pill?: boolean;
  hasError?: boolean;
}

export function Select({
  options,
  value,
  onChange,
  placeholder = "Select...",
  className,
  pill = false,
  hasError = false,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useDismiss(rootRef, open, () => setOpen(false));

  const selected = options.find((opt) => opt.value === value);

  return (
    <div ref={rootRef} className={cn("relative w-full min-w-0", className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-invalid={hasError || undefined}
        className={cn(
          "flex w-full items-center justify-between gap-2 border bg-surface px-4 text-left text-sm text-ink transition-all hover:border-lime-ring",
          pill ? "h-11 rounded-full" : "h-11 sm:h-12 rounded-[13px]",
          hasError ? "border-danger" : "border-line-strong",
          open && "border-lime-ring shadow-[var(--shadow-lime)]",
        )}
      >
        <span className={cn("truncate", !selected && "text-subtle")}>{selected?.label ?? placeholder}</span>
        <Icon
          name="chevron-down"
          size={16}
          className={cn("text-muted transition-transform duration-200", open && "rotate-180 text-forest")}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-[18px] border border-line-strong bg-surface p-1.5 shadow-[var(--shadow-float)]">
          <div role="listbox" className="scrollbar-thin overscroll-contain max-h-56 overflow-y-auto pr-0.5">
            {options.map((opt) => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-[11px] px-3 py-2.5 text-left text-sm transition-colors",
                    active ? "bg-lime-tint font-medium text-forest" : "text-ink-soft hover:bg-surface-muted",
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {active && <Icon name="check" size={15} className="text-forest" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
