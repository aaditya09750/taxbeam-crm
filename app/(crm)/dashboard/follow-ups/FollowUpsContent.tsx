"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import {
  useDebounce,
  useFollowUpsQuery,
  useOperationsSuiteMutations,
  useUsersQuery,
} from "@/hooks";
import { formatIstDateTime, isSameCalendarDay } from "@/lib";
import type { FollowUpItem } from "@/types";
import { ClickToCallButton } from "@/components/shared";
import { CompleteFollowUpModal } from "@/components/modules/follow-ups";
import {
  Button,
  DataTable,
  DateTimePicker,
  FilterBar,
  FormField,
  Icon,
  KpiCard,
  Modal,
  SegmentTabs,
  Select,
  StatusBadge,
  type DataColumn,
} from "@/components/ui";

export function FollowUpsContent() {
  const { data: followUps = [] } = useFollowUpsQuery();
  const { data: users = [] } = useUsersQuery();
  const { rescheduleFollowUp } = useOperationsSuiteMutations();

  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");

  const [completingItem, setCompletingItem] = useState<FollowUpItem | null>(null);
  const [rescheduleItem, setRescheduleItem] = useState<FollowUpItem | null>(null);
  const [newScheduleDate, setNewScheduleDate] = useState("");

  const debounced = useDebounce(search, 250);

  const counts = useMemo(() => {
    const now = new Date();
    const weekLater = new Date(now.getTime() + 7 * 86400000);
    return {
      all: followUps.length,
      today: followUps.filter(
        (f) => f.status !== "COMPLETED" && isSameCalendarDay(new Date(f.scheduledAt), now),
      ).length,
      overdue: followUps.filter((f) => f.status === "OVERDUE").length,
      week: followUps.filter((f) => {
        const dt = new Date(f.scheduledAt);
        return f.status !== "COMPLETED" && dt >= now && dt <= weekLater;
      }).length,
      upcoming: followUps.filter((f) => f.status === "UPCOMING").length,
      completed: followUps.filter((f) => f.status === "COMPLETED").length,
    };
  }, [followUps]);

  const filtered = useMemo(() => {
    const now = new Date();
    const weekLater = new Date(now.getTime() + 7 * 86400000);
    const q = debounced.toLowerCase().trim();

    return followUps.filter((f) => {
      if (tab === "TODAY" && !(f.status !== "COMPLETED" && isSameCalendarDay(new Date(f.scheduledAt), now))) {
        return false;
      }
      if (tab === "OVERDUE" && f.status !== "OVERDUE") return false;
      if (tab === "WEEK") {
        const dt = new Date(f.scheduledAt);
        if (f.status === "COMPLETED" || dt < now || dt > weekLater) return false;
      }
      if (tab === "UPCOMING" && f.status !== "UPCOMING") return false;
      if (tab === "COMPLETED" && f.status !== "COMPLETED") return false;
      if (channelFilter !== "all" && f.channelHint !== channelFilter) return false;
      if (ownerFilter !== "all" && f.assignedToId !== ownerFilter) return false;
      if (!q) return true;
      return `${f.entityName} ${f.phoneNumber} ${f.remarks} ${f.assignedToName}`.toLowerCase().includes(q);
    });
  }, [followUps, tab, channelFilter, ownerFilter, debounced]);

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleItem || !newScheduleDate) return;
    await rescheduleFollowUp.mutateAsync({
      followUpId: rescheduleItem.id,
      nextScheduledAt: new Date(newScheduleDate).toISOString(),
    });
    setRescheduleItem(null);
    setNewScheduleDate("");
  };

  const columns: DataColumn<FollowUpItem>[] = [
    {
      key: "contact",
      header: "Contact & Topic",
      render: (row) => (
        <div className="min-w-0">
          {row.entityType === "LEAD" ? (
            <Link href={`${APP_ROUTES.LEADS}/${row.entityId}`} className="font-medium text-ink hover:text-forest hover:underline">
              {row.entityName}
            </Link>
          ) : (
            <p className="font-medium text-ink">{row.entityName}</p>
          )}
          <p className="text-xs text-muted line-clamp-1">{row.outcomeNote ? `Done: ${row.outcomeNote}` : row.remarks}</p>
        </div>
      ),
    },
    {
      key: "channel",
      header: "Channel & Owner",
      render: (row) => (
        <div>
          <StatusBadge label={row.channelHint.replace(/_/g, " ")} tone="neutral" dot={false} />
          <p className="mt-1 text-xs text-muted">{row.assignedToName}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <StatusBadge
          label={row.status}
          tone={row.status === "OVERDUE" ? "danger" : row.status === "COMPLETED" ? "positive" : "lime"}
        />
      ),
    },
    {
      key: "scheduled",
      header: "Scheduled Slot",
      render: (row) => (
        <span className="text-xs text-ink-soft tabular-metrics">{formatIstDateTime(row.scheduledAt)}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          {row.status !== "COMPLETED" && (
            <>
              <Button variant="lime" size="sm" onClick={() => setCompletingItem(row)}>
                Complete
              </Button>
              <Button
                variant="outline"
                size="sm"
                title="Reschedule follow-up"
                onClick={() => {
                  setRescheduleItem(row);
                  setNewScheduleDate("");
                }}
              >
                <Icon name="calendar-clock" size={14} />
              </Button>
            </>
          )}
          <ClickToCallButton
            entityType={row.entityType}
            entityId={row.entityId}
            entityName={row.entityName}
            phoneNumber={row.phoneNumber}
            compact
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Follow-Ups &amp; Callbacks</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted">
          Protect response SLAs with today, overdue &amp; 7-day schedules, rescheduling, and chained callbacks.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Due Today" value={counts.today} hint="Priority schedule" icon="calendar-clock" active accent="lime" />
        <KpiCard
          label="Overdue SLA"
          value={counts.overdue}
          hint="Needs immediate outreach"
          icon="flame"
          accent={counts.overdue > 0 ? "danger" : "neutral"}
        />
        <KpiCard label="Next 7 Days" value={counts.week} hint="Booked callbacks" icon="phone-call" accent="neutral" />
        <KpiCard label="Completed" value={counts.completed} hint="Closed engagements" icon="check-circle" accent="positive" />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        onReset={() => {
          setTab("all");
          setSearch("");
          setChannelFilter("all");
          setOwnerFilter("all");
        }}
        quickTabs={
          <SegmentTabs
            value={tab}
            onChange={setTab}
            options={[
              { value: "all", label: `All (${counts.all})` },
              { value: "TODAY", label: `Today (${counts.today})` },
              { value: "OVERDUE", label: `Overdue (${counts.overdue})` },
              { value: "WEEK", label: `This Week (${counts.week})` },
              { value: "UPCOMING", label: `Upcoming (${counts.upcoming})` },
              { value: "COMPLETED", label: `Completed (${counts.completed})` },
            ]}
          />
        }
        filters={
          <>
            <Select
              value={channelFilter}
              onChange={setChannelFilter}
              options={[
                { value: "all", label: "All Channels" },
                { value: "CALL", label: "Phone Call" },
                { value: "EMAIL", label: "Email" },
                { value: "PORTAL_MESSAGE", label: "Portal Message" },
              ]}
            />
            <Select
              value={ownerFilter}
              onChange={setOwnerFilter}
              options={[
                { value: "all", label: "All Executives" },
                ...users.filter((u) => u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name })),
              ]}
            />
          </>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        getRowKey={(row) => row.id}
        emptyIcon="calendar-clock"
        renderMobileCard={(row) => (
          <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">{row.entityName}</p>
                <p className="text-xs text-muted line-clamp-2">{row.remarks}</p>
              </div>
              <StatusBadge
                label={row.status}
                tone={row.status === "OVERDUE" ? "danger" : row.status === "COMPLETED" ? "positive" : "lime"}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line/60">
              <span className="text-[11px] text-muted tabular-metrics">{formatIstDateTime(row.scheduledAt)}</span>
              <div className="flex items-center gap-1.5">
                {row.status !== "COMPLETED" && (
                  <Button variant="lime" size="sm" onClick={() => setCompletingItem(row)}>
                    Complete
                  </Button>
                )}
                <ClickToCallButton
                  entityType={row.entityType}
                  entityId={row.entityId}
                  entityName={row.entityName}
                  phoneNumber={row.phoneNumber}
                  compact
                />
              </div>
            </div>
          </div>
        )}
      />

      <CompleteFollowUpModal
        followUp={completingItem}
        onClose={() => setCompletingItem(null)}
      />

      <Modal
        open={Boolean(rescheduleItem)}
        onClose={() => setRescheduleItem(null)}
        title={rescheduleItem ? `Reschedule • ${rescheduleItem.entityName}` : "Reschedule Follow-Up"}
        subtitle={rescheduleItem ? rescheduleItem.remarks : ""}
      >
        <form onSubmit={handleRescheduleSubmit} className="space-y-4">
          <FormField label="New Date & Time" required>
            <DateTimePicker
              mode="datetime"
              value={newScheduleDate}
              onChange={setNewScheduleDate}
              placeholder="Pick rescheduled date & time..."
            />
          </FormField>
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button variant="ghost" onClick={() => setRescheduleItem(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="lime" disabled={!newScheduleDate || rescheduleFollowUp.isPending}>
              {rescheduleFollowUp.isPending ? "Saving..." : "Confirm Reschedule"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
