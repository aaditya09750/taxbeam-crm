"use client";

import { useNotificationsQuery } from "@/hooks";
import { formatIstDateTime } from "@/lib";
import { EmptyState, StatusBadge } from "@/components/ui";

export function NotificationsContent() {
  const { data: items = [] } = useNotificationsQuery();

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Notifications</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted">
          Stage alerts, follow-up reminders, task deadlines, and customer updates.
        </p>
      </header>

      {items.length === 0 ? (
        <EmptyState
          title="You're all caught up"
          description="Stage alerts, callback reminders, and task notifications appear here."
          icon="bell"
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)]"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">{item.title}</p>
                <p className="mt-0.5 text-xs text-muted">{item.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge label={item.category.replace("_", " ")} tone={item.read ? "neutral" : "lime"} />
                <span className="text-xs text-subtle tabular-metrics">{formatIstDateTime(item.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
