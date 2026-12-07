"use client";

import { useMemo, useState } from "react";
import { useDebounce, useFollowUpsQuery } from "@/hooks";
import { formatIstDateTime } from "@/lib";
import type { FollowUpItem } from "@/types";
import { ClickToCallButton } from "@/components/shared";
import { DataTable, FilterBar, KpiCard, SegmentTabs, StatusBadge, type DataColumn } from "@/components/ui";

export function FollowUpsContent() {
  const { data: items = [] } = useFollowUpsQuery();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const debounced = useDebounce(search, 300);

  const filtered = useMemo(() => {
    const q = debounced.toLowerCase().trim();
    return items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return `${item.entityName} ${item.remarks} ${item.phoneNumber}`.toLowerCase().includes(q);
    });
  }, [items, debounced, statusFilter]);

  const columns: DataColumn<FollowUpItem>[] = [
    {
      key: "entity",
      header: "Lead / Customer",
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.entityName}</p>
          <p className="text-xs text-muted">{row.entityType}</p>
        </div>
      ),
    },
    {
      key: "remarks",
      header: "Remarks",
      render: (row) => <p className="max-w-xs truncate text-xs text-ink-soft">{row.remarks}</p>,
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
      key: "when",
      header: "Scheduled At",
      render: (row) => <span className="text-xs text-muted tabular-metrics">{formatIstDateTime(row.scheduledAt)}</span>,
    },
    {
      key: "call",
      header: "Action",
      align: "right",
      render: (row) => (
        <ClickToCallButton
          entityType={row.entityType}
          entityId={row.entityId}
          entityName={row.entityName}
          phoneNumber={row.phoneNumber}
          compact
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Follow-Ups &amp; Callbacks</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted">
          Centralized upcoming &amp; overdue client callbacks with reminders.
        </p>
      </header>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        onReset={() => {
          setSearch("");
          setStatusFilter("all");
        }}
        quickTabs={
          <SegmentTabs
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "all", label: "All Follow-Ups" },
              { value: "UPCOMING", label: "Upcoming" },
              { value: "OVERDUE", label: "Overdue" },
            ]}
          />
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard label="Total Scheduled" value={items.length} accent="lime" />
        <KpiCard label="Upcoming" value={items.filter((i) => i.status === "UPCOMING").length} accent="positive" />
        <KpiCard label="Overdue Alerts" value={items.filter((i) => i.status === "OVERDUE").length} accent="danger" />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowKey={(row) => row.id}
        emptyIcon={items.length > 0 ? "search-x" : "calendar-clock"}
        renderMobileCard={(row) => (
          <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-ink">{row.entityName}</p>
                <p className="text-xs text-muted tabular-metrics">{formatIstDateTime(row.scheduledAt)}</p>
              </div>
              <StatusBadge label={row.status} tone={row.status === "OVERDUE" ? "danger" : "lime"} />
            </div>
            <p className="text-xs text-ink-soft">{row.remarks}</p>
            <div className="flex items-center justify-between pt-1 border-t border-line/60">
              <span className="text-xs text-muted tabular-metrics">{row.phoneNumber}</span>
              <ClickToCallButton
                entityType={row.entityType}
                entityId={row.entityId}
                entityName={row.entityName}
                phoneNumber={row.phoneNumber}
              />
            </div>
          </div>
        )}
      />
    </div>
  );
}
