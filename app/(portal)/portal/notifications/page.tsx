import type { Metadata } from "next";
import { crmServerService } from "@/services/server/crmServerService";
import { formatIstDateTime } from "@/lib";
import { StatusBadge } from "@/components/ui";

export const metadata: Metadata = {
  title: "Status Notifications",
  description: "Client-facing progress notifications from Tax Beam.",
};

export default async function CustomerPortalNotificationsPage() {
  const notifications = await crmServerService.getPortalNotifications();

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-medium text-ink">Status Notifications</h1>
        <p className="text-xs text-muted">Official milestones and document updates for your account</p>
      </header>

      <div className="space-y-2.5">
        {notifications.map((item) => (
          <div
            key={item.id}
            className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-sm font-medium text-ink">{item.title}</p>
              <p className="mt-0.5 text-xs text-muted">{item.message}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <StatusBadge label="Client Update" tone="lime" />
              <span className="text-xs text-subtle tabular-metrics">{formatIstDateTime(item.createdAt)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
