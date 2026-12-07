import { formatIstDateTime } from "@/lib";
import type { ActivityEntry, ActivityKind } from "@/types";
import { Icon } from "@/components/ui";

const ICON_BY_KIND: Record<ActivityKind, string> = {
  CALL: "phone-call",
  NOTE: "file-text",
  STAGE_CHANGE: "git-branch",
  TASK: "check-square",
  FOLLOW_UP: "calendar-clock",
  CONVERSION: "user-check",
};

export function ActivityTimeline({ items }: { items: ActivityEntry[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-[18px] border border-dashed border-line-strong bg-canvas/70 p-6 text-center text-xs text-muted">
        No activity recorded yet for this profile.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.id} className="flex items-start gap-3 rounded-[18px] border border-line bg-canvas/60 p-3.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full border border-lime-ring/50 bg-lime-tint text-forest">
            <Icon name={ICON_BY_KIND[item.kind]} size={15} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <p className="text-xs sm:text-sm font-medium text-ink">{item.title}</p>
              <span className="text-[11px] text-subtle tabular-metrics">{formatIstDateTime(item.createdAt)}</span>
            </div>
            <p className="mt-1 text-xs text-muted leading-relaxed">{item.description}</p>
            <p className="mt-1 text-[11px] font-medium text-forest">By {item.actorName}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
