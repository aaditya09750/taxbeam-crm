"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { useDebounce, useFollowUpsQuery, useOperationsSuiteMutations, useUsersQuery } from "@/hooks";
import { formatIstDateTime, isSameCalendarDay } from "@/lib";
import type { FollowUpItem } from "@/types";
import { ClickToCallButton, ScheduleFollowUpModal } from "@/components/shared";
import { CompleteFollowUpModal } from "@/components/modules/follow-ups";
import {
  Button,
  DataTable,
  DateTimePicker,
  EmptyState,
  FilterBar,
  FormField,
  Icon,
  KpiCard,
  Modal,
  ModuleSkeleton,
  SegmentTabs,
  Select,
  StatusBadge,
  Tooltip,
  type DataColumn,
} from "@/components/ui";

export function FollowUpsContent() {
  const { data: followUps = [], isLoading, isError, error, refetch } = useFollowUpsQuery();
  const { data: users = [] } = useUsersQuery();
  const { rescheduleFollowUp, deleteFollowUp } = useOperationsSuiteMutations();

  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [completingItem, setCompletingItem] = useState<FollowUpItem | null>(null);
  const [rescheduleItem, setRescheduleItem] = useState<FollowUpItem | null>(null);
  const [newScheduleDate, setNewScheduleDate] = useState("");
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);

  const resetFilters = () => {
    setTab("all");
    setSearch("");
    setChannelFilter("all");
    setOwnerFilter("all");
  };

  const debounced = useDebounce(search, 250);

  const counts = useMemo(() => {
    const now = new Date();
    const weekLater = new Date(now.getTime() + 7 * 86400000);
    return {
      all: followUps.length,
      today: followUps.filter((f) => f.status !== "COMPLETED" && isSameCalendarDay(new Date(f.scheduledAt), now))
        .length,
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
    if (!rescheduleItem) return;
    if (!newScheduleDate || Number.isNaN(Date.parse(newScheduleDate))) {
      setRescheduleError("Select a valid rescheduled date & time.");
      return;
    }
    setRescheduleError(null);
    try {
      await rescheduleFollowUp.mutateAsync({
        followUpId: rescheduleItem.id,
        nextScheduledAt: new Date(newScheduleDate).toISOString(),
      });
      setRescheduleItem(null);
      setNewScheduleDate("");
    } catch (err) {
      setRescheduleError(err instanceof Error ? err.message : "Could not reschedule follow-up.");
    }
  };

  const columns: DataColumn<FollowUpItem>[] = [
    {
      key: "contact",
      header: "Contact & Topic",
      render: (row) => (
        <div className="min-w-0">
          {row.entityType === "LEAD" ? (
            <Link
              href={`${APP_ROUTES.LEADS}/${row.entityId}`}
              className="font-medium text-ink hover:text-forest hover:underline"
            >
              {row.entityName}
            </Link>
          ) : (
            <p className="font-medium text-ink">{row.entityName}</p>
          )}
          <p className="text-xs text-muted line-clamp-1">
            {row.outcomeNote ? `Done: ${row.outcomeNote}` : row.remarks}
          </p>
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
              <Tooltip content="Reschedule follow-up">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setRescheduleItem(row);
                    setNewScheduleDate("");
                    setRescheduleError(null);
                  }}
                >
                  <Icon name="calendar-clock" size={14} />
                </Button>
              </Tooltip>
            </>
          )}
          <Tooltip content="Remove follow-up">
            <Button variant="danger" size="sm" onClick={() => deleteFollowUp.mutate(row.id)}>
              <Icon name="trash" size={14} />
            </Button>
          </Tooltip>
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

  if (isLoading && followUps.length === 0) {
    return <ModuleSkeleton />;
  }

  if (isError && followUps.length === 0) {
    return (
      <EmptyState
        title="Unable to load follow-ups"
        description={error instanceof Error ? error.message : "Verify your session and retry."}
        icon="info"
        action={
          <Button variant="lime" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Follow-Ups &amp; Callbacks</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Protect response SLAs with today, overdue &amp; 7-day schedules, rescheduling, and chained callbacks.
          </p>
        </div>
        <Button variant="lime" size="sm" onClick={() => setScheduleOpen(true)}>
          <Icon name="plus" size={15} />
          <span>Schedule Follow-Up</span>
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Due Today"
          value={counts.today}
          hint="Priority schedule"
          icon="calendar-clock"
          active
          accent="lime"
        />
        <KpiCard
          label="Overdue SLA"
          value={counts.overdue}
          hint="Needs immediate outreach"
          icon="flame"
          accent={counts.overdue > 0 ? "danger" : "neutral"}
        />
        <KpiCard label="Next 7 Days" value={counts.week} hint="Booked callbacks" icon="phone-call" accent="neutral" />
        <KpiCard
          label="Completed"
          value={counts.completed}
          hint="Closed engagements"
          icon="check-circle"
          accent="positive"
        />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        onReset={resetFilters}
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
                { value: "MEETING", label: "Consultation Meeting" },
              ]}
            />
            <Select
              value={ownerFilter}
              onChange={setOwnerFilter}
              options={[
                { value: "all", label: "All Executives" },
                ...users.filter((u) => u.active && u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name })),
              ]}
            />
          </>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        getRowKey={(row) => row.id}
        emptyIcon={followUps.length > 0 ? "search-x" : "calendar-clock"}
        emptyTitle={followUps.length > 0 ? "No follow-ups match active filters" : "No follow-ups scheduled yet"}
        emptyDescription={
          followUps.length > 0
            ? `${followUps.length} follow-up(s) exist, but none match your filters.`
            : "Schedule a callback for a lead or customer to start tracking SLAs."
        }
        emptyAction={
          followUps.length > 0 ? (
            <Button variant="outline" size="sm" onClick={resetFilters}>
              Clear Active Filters
            </Button>
          ) : (
            <Button variant="lime" size="sm" onClick={() => setScheduleOpen(true)}>
              Schedule Follow-Up
            </Button>
          )
        }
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

      <ScheduleFollowUpModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} />

      <CompleteFollowUpModal followUp={completingItem} onClose={() => setCompletingItem(null)} />

      <Modal
        open={Boolean(rescheduleItem)}
        onClose={() => setRescheduleItem(null)}
        title={rescheduleItem ? `Reschedule • ${rescheduleItem.entityName}` : "Reschedule Follow-Up"}
        subtitle={rescheduleItem ? rescheduleItem.remarks : ""}
      >
        <form noValidate onSubmit={handleRescheduleSubmit} className="space-y-4">
          <FormField label="New Date & Time" required error={rescheduleError ?? undefined}>
            <DateTimePicker
              mode="datetime"
              value={newScheduleDate}
              onChange={(v) => {
                setNewScheduleDate(v);
                setRescheduleError(null);
              }}
              minToday
              hasError={Boolean(rescheduleError)}
              placeholder="Pick rescheduled date & time..."
            />
          </FormField>
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button type="button" variant="ghost" onClick={() => setRescheduleItem(null)}>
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
