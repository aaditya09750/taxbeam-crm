"use client";

import { useNotificationsQuery, useOperationsSuiteMutations } from "@/hooks";
import { cn, formatIstDateTime } from "@/lib";
import { Button, EmptyState, Icon, ModuleSkeleton, StatusBadge } from "@/components/ui";

export function PortalNotificationsContent() {
  const { data: notifications = [], isLoading, isError, error, refetch } = useNotificationsQuery();
  const { markNotificationRead, markAllNotificationsRead } = useOperationsSuiteMutations();

  if (isLoading && notifications.length === 0) {
    return <ModuleSkeleton />;
  }

  if (isError && notifications.length === 0) {
    return (
      <EmptyState
        title="Unable to load status notifications"
        description={error instanceof Error ? error.message : "Verify your session and retry."}
        icon="info"
        action={
          <Button variant="lime" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  const clientNotifications = notifications.filter((n) => n.recipientRole === "CUSTOMER");
  const unreadCount = clientNotifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-4">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-medium text-ink">Status Notifications</h1>
          <p className="text-xs text-muted">Official milestones and filing updates released for your account</p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={() => markAllNotificationsRead.mutate()}>
            <Icon name="check" size={14} />
            <span>Mark All Read ({unreadCount})</span>
          </Button>
        )}
      </header>

      {clientNotifications.length === 0 ? (
        <EmptyState
          icon="bell"
          title="No updates yet"
          description="Compliance filing milestones from your Tax Beam advisor will appear here."
        />
      ) : (
        <div className="space-y-2.5">
          {clientNotifications.map((item) => (
            <div
              key={item.id}
              onClick={() => !item.read && markNotificationRead.mutate(item.id)}
              className={cn(
                "rounded-[22px] border p-4 shadow-[var(--shadow-card)] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between transition-all cursor-pointer",
                item.read ? "border-line bg-surface" : "border-lime-ring bg-lime-tint/35",
              )}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!item.read && <span className="size-2 rounded-full bg-forest shrink-0" />}
                  <p className="text-sm font-medium text-ink">{item.title}</p>
                </div>
                <p className="mt-0.5 text-xs text-muted">{item.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge label={item.read ? "Read" : "New Update"} tone={item.read ? "neutral" : "lime"} />
                <span className="text-xs text-subtle tabular-metrics">{formatIstDateTime(item.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
