import { cn } from "@/lib";

export type BadgeTone = "lime" | "forest" | "positive" | "warning" | "danger" | "neutral";

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  lime: "bg-lime-tint text-ink border-lime-ring/60",
  forest: "bg-forest/10 text-forest border-forest/20",
  positive: "bg-positive-soft text-positive border-positive/20",
  warning: "bg-warning-soft text-warning border-warning/20",
  danger: "bg-danger-soft text-danger border-danger/20",
  neutral: "bg-surface-muted text-ink-soft border-line",
};

const DOT_CLASSES: Record<BadgeTone, string> = {
  lime: "bg-lime border border-forest/30",
  forest: "bg-forest",
  positive: "bg-positive",
  warning: "bg-warning",
  danger: "bg-danger",
  neutral: "bg-subtle",
};

export function StatusBadge({ label, tone = "neutral", dot = true, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {dot && <span className={cn("size-1.5 rounded-full shrink-0", DOT_CLASSES[tone])} />}
      <span>{label}</span>
    </span>
  );
}
