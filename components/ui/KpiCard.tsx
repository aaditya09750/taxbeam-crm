import { cn } from "@/lib";
import { Icon, type IconName } from "./Icon";

interface KpiCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: IconName;
  accent?: "lime" | "positive" | "warning" | "danger" | "neutral";
  active?: boolean;
  className?: string;
}

const ICON_ACCENT: Record<NonNullable<KpiCardProps["accent"]>, string> = {
  lime: "bg-lime text-ink border-lime-ring/50",
  positive: "bg-positive-soft/75 text-positive border-positive/15",
  warning: "bg-warning-soft/75 text-warning border-warning/15",
  danger: "bg-coral-soft text-coral border-coral/20",
  neutral: "bg-surface-muted text-muted border-line",
};

const DOT_ACCENT: Record<NonNullable<KpiCardProps["accent"]>, string> = {
  lime: "bg-olive-stroke",
  positive: "bg-positive",
  warning: "bg-warning",
  danger: "bg-coral",
  neutral: "bg-subtle",
};

export function KpiCard({ label, value, hint, icon, accent = "neutral", active = false, className }: KpiCardProps) {
  return (
    <div
      className={cn(
        "rounded-[24px] border p-4 sm:p-5 transition-all shadow-[var(--shadow-card)] min-w-0",
        active
          ? "border-lime-ring/55 bg-gradient-to-br from-lime-tint/75 via-surface to-surface"
          : "border-line/90 bg-surface",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-muted uppercase tracking-wider truncate">{label}</span>
        {icon && (
          <span className={cn("grid size-8 shrink-0 place-items-center rounded-full border", ICON_ACCENT[accent])}>
            <Icon name={icon} size={15} />
          </span>
        )}
      </div>
      <div className="mt-3 text-2xl sm:text-[28px] font-normal tracking-tight text-ink tabular-metrics leading-none">
        {value}
      </div>
      {hint && (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs text-muted truncate">
          <span className={cn("size-1.5 shrink-0 rounded-full", DOT_ACCENT[accent])} />
          <span className="truncate">{hint}</span>
        </p>
      )}
    </div>
  );
}
