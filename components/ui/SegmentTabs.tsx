"use client";

import { cn } from "@/lib";
import type { SelectOption } from "@/types";

interface SegmentTabsProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function SegmentTabs({ options, value, onChange, className }: SegmentTabsProps) {
  return (
    <div role="tablist" className={cn("flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5", className)}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-xs sm:text-sm font-medium whitespace-nowrap transition-all",
              active
                ? "border-forest/20 bg-surface text-ink shadow-xs"
                : "border-transparent bg-surface-muted/70 text-muted hover:bg-surface-muted hover:text-ink",
            )}
          >
            {active && <span className="size-2 rounded-full bg-lime border border-forest/30 shrink-0" />}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
