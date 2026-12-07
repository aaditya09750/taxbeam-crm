"use client";

import { useMemo, useState } from "react";
import { CALLING_PROVIDER_LABELS } from "@/constants";
import { useCallsQuery, useDebounce } from "@/hooks";
import { formatDuration, formatIstDateTime } from "@/lib";
import type { CallLog } from "@/types";
import { ClickToCallButton } from "@/components/shared";
import { DataTable, FilterBar, KpiCard, SegmentTabs, StatusBadge, type DataColumn } from "@/components/ui";

export function CallsContent() {
  const { data: calls = [] } = useCallsQuery();
  const [search, setSearch] = useState("");
  const [providerFilter, setProviderFilter] = useState("all");
  const debounced = useDebounce(search, 300);

  const filtered = useMemo(() => {
    const q = debounced.toLowerCase().trim();
    return calls.filter((c) => {
      if (providerFilter !== "all" && c.provider !== providerFilter) return false;
      if (!q) return true;
      return `${c.entityName} ${c.phoneNumber} ${c.notes} ${c.executiveName}`.toLowerCase().includes(q);
    });
  }, [calls, debounced, providerFilter]);

  const columns: DataColumn<CallLog>[] = [
    {
      key: "contact",
      header: "Contact",
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.entityName}</p>
          <p className="text-xs text-muted tabular-metrics">{row.phoneNumber}</p>
        </div>
      ),
    },
    {
      key: "provider",
      header: "Provider",
      render: (row) => <StatusBadge label={CALLING_PROVIDER_LABELS[row.provider]} tone="forest" />,
    },
    {
      key: "status",
      header: "Status & Duration",
      render: (row) => (
        <div className="flex items-center gap-2">
          <StatusBadge label={row.status} tone={row.status === "COMPLETED" ? "positive" : "danger"} />
          <span className="text-xs text-muted tabular-metrics">{formatDuration(row.durationSeconds)}</span>
        </div>
      ),
    },
    {
      key: "notes",
      header: "Notes & Remarks",
      render: (row) => <p className="max-w-xs truncate text-xs text-ink-soft">{row.notes}</p>,
    },
    {
      key: "time",
      header: "Time",
      render: (row) => <span className="text-xs text-muted tabular-metrics">{formatIstDateTime(row.startedAt)}</span>,
    },
    {
      key: "callback",
      header: "Call",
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
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Calls &amp; Dialer Logs</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted">
          Click-to-Call activity synchronized from Zoom Phone and RingCentral with recordings &amp; notes.
        </p>
      </header>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        onReset={() => {
          setSearch("");
          setProviderFilter("all");
        }}
        quickTabs={
          <SegmentTabs
            value={providerFilter}
            onChange={setProviderFilter}
            options={[
              { value: "all", label: "All Calls" },
              { value: "ZOOM_PHONE", label: "Zoom Phone" },
              { value: "RINGCENTRAL", label: "RingCentral" },
            ]}
          />
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Calls" value={calls.length} accent="lime" />
        <KpiCard label="Completed" value={calls.filter((c) => c.status === "COMPLETED").length} accent="positive" />
        <KpiCard label="Missed" value={calls.filter((c) => c.status === "MISSED").length} accent="danger" />
        <KpiCard label="Recordings Synced" value={calls.filter((c) => !!c.recordingUrl).length} />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowKey={(row) => row.id}
        emptyIcon={calls.length > 0 ? "search-x" : "phone-call"}
        renderMobileCard={(row) => (
          <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-ink">{row.entityName}</p>
                <p className="text-xs text-muted tabular-metrics">{row.phoneNumber}</p>
              </div>
              <StatusBadge label={CALLING_PROVIDER_LABELS[row.provider]} tone="forest" />
            </div>
            <p className="text-xs text-ink-soft">{row.notes}</p>
            <div className="flex items-center justify-between pt-1 border-t border-line/60">
              <span className="text-xs text-muted tabular-metrics">{formatDuration(row.durationSeconds)}</span>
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
