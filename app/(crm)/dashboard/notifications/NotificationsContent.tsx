"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { useNotificationsQuery, useOperationsSuiteMutations } from "@/hooks";
import { cn, formatIstDateTime } from "@/lib";
import {
  Button,
  EmptyState,
  Icon,
  KpiCard,
  SegmentTabs,
  StatusBadge,
} from "@/components/ui";

export function NotificationsContent() {
  const { data: notifications = [] } = useNotificationsQuery();
  const { markNotificationRead, markAllNotificationsRead } = useOperationsSuiteMutations();

  const [filterTab, setFilterTab] = useState("all");

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const filtered = useMemo(() => {
    return notifications.filter((item) => {
      if (filterTab === "unread") return !item.read;
      if (filterTab === "portal") return item.recipientRole === "CUSTOMER" || item.category === "PORTAL_UPDATE";
      if (filterTab === "crm") return item.recipientRole !== "CUSTOMER";
      return true;
    });
  }, [notifications, filterTab]);

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Notifications Center</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            In-app CRM activity feed, overdue SLA triggers, and live Customer Portal broadcast updates.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button variant="lime" size="sm" onClick={() => markAllNotificationsRead.mutate()}>
            <Icon name="check" size={14} />
            <span>Mark All Read ({unreadCount})</span>
          </Button>
        )}
      </header>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <KpiCard label="Total Alerts" value={notifications.length} icon="bell" active accent="lime" />
        <KpiCard
          label="Unread"
          value={unreadCount}
          icon="flame"
          accent={unreadCount > 0 ? "warning" : "positive"}
        />
        <KpiCard
          label="Client Portal Updates"
          value={notifications.filter((n) => n.category === "PORTAL_UPDATE").length}
          icon="check-circle"
          accent="positive"
        />
      </div>

      <SegmentTabs
        value={filterTab}
        onChange={setFilterTab}
        options={[
          { value: "all", label: `All (${notifications.length})` },
          { value: "unread", label: `Unread (${unreadCount})` },
          { value: "crm", label: "Internal CRM" },
          { value: "portal", label: "Portal Broadcasts" },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon="bell"
          title="All caught up"
          description="No unread notifications match your selected filter."
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const href =
              item.entityType === "LEAD" && item.entityId
                ? `${APP_ROUTES.LEADS}/${item.entityId}`
                : item.entityType === "CUSTOMER"
                  ? APP_ROUTES.CUSTOMERS
                  : null;

            return (
              <div
                key={item.id}
                onClick={() => !item.read && markNotificationRead.mutate(item.id)}
                className={cn(
                  "rounded-[22px] border p-4 shadow-[var(--shadow-card)] flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between transition-all cursor-pointer",
                  item.read ? "border-line bg-surface" : "border-lime-ring bg-lime-tint/35",
                )}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!item.read && <span className="size-2 rounded-full bg-forest shrink-0" />}
                    <p className="text-sm font-medium text-ink">{item.title}</p>
                    <StatusBadge
                      label={item.category.replace(/_/g, " ")}
                      tone={item.recipientRole === "CUSTOMER" ? "positive" : "lime"}
                      dot={false}
                    />
                  </div>
                  <p className="text-xs text-muted">{item.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-subtle tabular-metrics">{formatIstDateTime(item.createdAt)}</span>
                  {href && (
                    <Link href={href} onClick={(e) => e.stopPropagation()}>
                      <Button variant="outline" size="sm">
                        Open
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
