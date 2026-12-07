"use client";

import { cn } from "@/lib";

interface SwitchOption {
  value: string;
  label: string;
}

interface SegmentedSwitchProps {
  options: [SwitchOption, SwitchOption];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function SegmentedSwitch({ options, value, onChange, className }: SegmentedSwitchProps) {
  return (
    <div className={cn("grid grid-cols-2 gap-1 rounded-[16px] border border-line bg-surface-muted p-1", className)}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "min-h-10 rounded-[12px] px-3 text-xs sm:text-sm font-medium transition-all",
              active ? "bg-lime text-ink shadow-xs" : "text-muted hover:text-ink",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
