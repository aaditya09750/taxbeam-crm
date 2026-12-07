import { cn } from "@/lib";
import { Icon } from "./Icon";

interface KpiCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: string;
  accent?: "lime" | "positive" | "warning" | "danger" | "neutral";
  active?: boolean;
  className?: string;
}

const ACCENT_SURFACE = {
  lime: "bg-lime-tint/70 border-lime-ring/60",
  positive: "bg-positive-soft/45 border-positive/20",
  warning: "bg-warning-soft/55 border-warning/20",
  danger: "bg-danger-soft/55 border-danger/20",
  neutral: "bg-surface border-line",
} as const;

export function KpiCard({ label, value, hint, icon, accent = "neutral", active = false, className }: KpiCardProps) {
  return (
    <div
      className={cn(
        "rounded-[22px] sm:rounded-[24px] border p-4 sm:p-5 transition-all shadow-[var(--shadow-card)] min-w-0",
        ACCENT_SURFACE[accent],
        active && "ring-2 ring-lime-ring",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-muted uppercase tracking-wide truncate">{label}</span>
        {icon && (
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface border border-line text-forest">
            <Icon name={icon} size={15} />
          </span>
        )}
      </div>
      <div className="mt-2.5 text-2xl sm:text-[28px] font-normal tracking-tight text-ink tabular-metrics leading-none">
        {value}
      </div>
      {hint && <p className="mt-2 text-xs text-muted truncate">{hint}</p>}
    </div>
  );
}
