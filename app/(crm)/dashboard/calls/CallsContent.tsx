"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { APP_ROUTES, CALL_OUTCOME_OPTIONS, CALLING_PROVIDER_LABELS } from "@/constants";
import { useCallsQuery, useDebounce, useUsersQuery } from "@/hooks";
import { exportRowsToCsv, formatDuration, formatIstDateTime, isSameCalendarDay } from "@/lib";
import type { CallLog } from "@/types";
import { ClickToCallButton } from "@/components/shared";
import { ConvertOrphanCallModal, DialerModal, EditCallNotesModal } from "@/components/modules/calls";
import {
  Button,
  DataTable,
  EmptyState,
  Icon,
  Input,
  KpiCard,
  ModuleSkeleton,
  SegmentTabs,
  Select,
  StatusBadge,
  Tooltip,
  type DataColumn,
} from "@/components/ui";

export function CallsContent() {
  const { data: calls = [], isLoading, isError, error, refetch } = useCallsQuery();
  const { data: users = [] } = useUsersQuery();

  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [execFilter, setExecFilter] = useState("all");
  const [outcomeFilter, setOutcomeFilter] = useState("all");

  const [dialerOpen, setDialerOpen] = useState(false);
  const [editingCall, setEditingCall] = useState<CallLog | null>(null);
  const [orphanCall, setOrphanCall] = useState<CallLog | null>(null);
  const [playingCallId, setPlayingCallId] = useState<string | null>(null);

  const debounced = useDebounce(search, 250);

  const execOptions = useMemo(
    () => [
      { value: "all", label: "All Executives" },
      ...users.filter((u) => u.active && u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name })),
    ],
    [users],
  );

  const outcomeOptions = [{ value: "all", label: "All Outcomes" }, ...CALL_OUTCOME_OPTIONS];

  const tabCounts = useMemo(() => {
    const now = new Date();
    return {
      all: calls.length,
      callback: calls.filter(
        (c) => c.outcome === "CALLBACK_REQUESTED" || c.outcome === "NO_ANSWER" || c.status === "MISSED",
      ).length,
      missed: calls.filter((c) => c.status === "MISSED").length,
      todayMissed: calls.filter((c) => c.status === "MISSED" && isSameCalendarDay(new Date(c.startedAt), now)).length,
      zoom: calls.filter((c) => c.provider === "ZOOM_PHONE").length,
      ring: calls.filter((c) => c.provider === "RINGCENTRAL").length,
      orphan: calls.filter((c) => Boolean(c.isOrphan)).length,
    };
  }, [calls]);

  const filteredCalls = useMemo(() => {
    const q = debounced.toLowerCase().trim();
    const now = new Date();
    return calls.filter((item) => {
      if (
        activeTab === "callback" &&
        item.outcome !== "CALLBACK_REQUESTED" &&
        item.outcome !== "NO_ANSWER" &&
        item.status !== "MISSED"
      ) {
        return false;
      }
      if (activeTab === "missed" && item.status !== "MISSED") return false;
      if (
        activeTab === "today_missed" &&
        !(item.status === "MISSED" && isSameCalendarDay(new Date(item.startedAt), now))
      ) {
        return false;
      }
      if (activeTab === "ZOOM_PHONE" && item.provider !== "ZOOM_PHONE") return false;
      if (activeTab === "RINGCENTRAL" && item.provider !== "RINGCENTRAL") return false;
      if (activeTab === "orphan" && !item.isOrphan) return false;
      if (execFilter !== "all" && item.executiveId !== execFilter) return false;
      if (outcomeFilter !== "all" && item.outcome !== outcomeFilter) return false;
      if (!q) return true;
      return `${item.entityName} ${item.phoneNumber} ${item.executiveName} ${item.notes}`.toLowerCase().includes(q);
    });
  }, [calls, activeTab, execFilter, outcomeFilter, debounced]);

  const connectedCount = calls.filter((c) => c.status === "COMPLETED").length;
  const connectRate = calls.length > 0 ? Math.round((connectedCount / calls.length) * 100) : 0;

  if (isLoading && calls.length === 0) {
    return <ModuleSkeleton />;
  }

  if (isError && calls.length === 0) {
    return (
      <EmptyState
        title="Unable to load call logs"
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

  const columns: DataColumn<CallLog>[] = [
    {
      key: "contact",
      header: "Caller & Contact",
      render: (row) => (
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {row.isOrphan ? (
              <span className="font-medium text-ink">{row.entityName}</span>
            ) : row.entityType === "LEAD" ? (
              <Link
                href={`${APP_ROUTES.LEADS}/${row.entityId}`}
                className="font-medium text-ink hover:text-forest hover:underline"
              >
                {row.entityName}
              </Link>
            ) : (
              <span className="font-medium text-ink">{row.entityName}</span>
            )}
            {row.isOrphan && <StatusBadge label="Orphan Call" tone="warning" dot={false} />}
          </div>
          <p className="text-xs text-muted font-mono tabular-metrics">{row.phoneNumber}</p>
        </div>
      ),
    },
    {
      key: "provider",
      header: "Line & Owner",
      render: (row) => (
        <div>
          <StatusBadge label={CALLING_PROVIDER_LABELS[row.provider]} tone="neutral" dot={false} />
          <p className="mt-1 text-xs text-muted">{row.executiveName}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status & Outcome",
      render: (row) => (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <StatusBadge
              label={row.status}
              tone={row.status === "COMPLETED" ? "positive" : row.status === "MISSED" ? "danger" : "warning"}
            />
            <span className="text-xs text-ink-soft font-medium">{row.outcome.replace(/_/g, " ")}</span>
          </div>
          <p className="text-xs text-muted line-clamp-1 max-w-[240px]">{row.notes}</p>
        </div>
      ),
    },
    {
      key: "duration",
      header: "Duration & Time",
      render: (row) => (
        <div className="tabular-metrics">
          <p className="text-sm font-medium text-ink">{formatDuration(row.durationSeconds)}</p>
          <p className="text-[11px] text-muted">{formatIstDateTime(row.startedAt)}</p>
        </div>
      ),
    },
    {
      key: "recording",
      header: "Recording",
      render: (row) => {
        if (row.status !== "COMPLETED") {
          return <span className="text-xs text-subtle">No audio</span>;
        }
        const playing = playingCallId === row.id;
        return (
          <div className="flex items-center gap-2">
            <Tooltip content={playing ? "Pause playback" : "Play call recording"}>
              <button
                type="button"
                onClick={() => setPlayingCallId(playing ? null : row.id)}
                className="grid size-8 shrink-0 place-items-center rounded-full border border-lime-ring bg-lime-tint text-forest hover:bg-lime"
              >
                <Icon name={playing ? "pause" : "play"} size={13} />
              </button>
            </Tooltip>
            <div className="w-20">
              <div className="h-1.5 rounded-full bg-surface-muted overflow-hidden">
                <div className={playing ? "h-full w-3/4 bg-forest transition-all" : "h-full w-1/3 bg-lime-ring"} />
              </div>
              <span className="text-[10px] text-muted tabular-metrics">
                {playing ? "Playing..." : formatDuration(row.durationSeconds)}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          {row.isOrphan && (
            <Button variant="lime" size="sm" onClick={() => setOrphanCall(row)}>
              Convert to Lead
            </Button>
          )}
          <Tooltip content="Edit call notes">
            <Button variant="outline" size="sm" onClick={() => setEditingCall(row)}>
              <Icon name="pencil" size={14} />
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

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Calls &amp; Dialer Center</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Zoom Phone &amp; RingCentral activity logs, missed callback queue, recordings &amp; orphan call recovery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportRowsToCsv(
                "taxbeam-call-logs.csv",
                filteredCalls.map((c) => ({
                  Contact: c.entityName,
                  Phone: c.phoneNumber,
                  Provider: CALLING_PROVIDER_LABELS[c.provider],
                  Executive: c.executiveName,
                  Status: c.status,
                  Outcome: c.outcome,
                  DurationSeconds: c.durationSeconds,
                  Notes: c.notes,
                  StartedAt: formatIstDateTime(c.startedAt),
                })),
              )
            }
          >
            <Icon name="download" size={15} />
            <span>Export CSV</span>
          </Button>
          <Button variant="lime" size="sm" onClick={() => setDialerOpen(true)}>
            <Icon name="phone-call" size={15} />
            <span>Quick Dialer</span>
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Logged Calls"
          value={calls.length}
          hint="Zoom Phone & RingCentral"
          icon="phone-call"
          active
          accent="lime"
        />
        <KpiCard
          label="Connect Rate"
          value={`${connectRate}%`}
          hint={`${connectedCount} connected calls`}
          icon="check"
          accent="positive"
        />
        <KpiCard
          label="Needs Callback"
          value={tabCounts.callback}
          hint={`${tabCounts.missed} missed total`}
          icon="phone-missed"
          accent={tabCounts.callback > 0 ? "danger" : "neutral"}
        />
        <KpiCard
          label="Orphan Calls"
          value={tabCounts.orphan}
          hint="Unlinked inbound callers"
          icon="user-plus"
          accent={tabCounts.orphan > 0 ? "warning" : "neutral"}
        />
      </div>

      <section className="rounded-[24px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-3">
        <SegmentTabs
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { value: "all", label: `All (${tabCounts.all})` },
            { value: "callback", label: `Needs Callback (${tabCounts.callback})` },
            { value: "missed", label: `Missed (${tabCounts.missed})` },
            { value: "today_missed", label: `Today Missed (${tabCounts.todayMissed})` },
            { value: "ZOOM_PHONE", label: `Zoom Phone (${tabCounts.zoom})` },
            { value: "RINGCENTRAL", label: `RingCentral (${tabCounts.ring})` },
            { value: "orphan", label: `Orphan Calls (${tabCounts.orphan})` },
          ]}
        />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Icon
              name="search"
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contact, phone, executive or remarks..."
              className="pl-10"
            />
          </div>
          <Select options={execOptions} value={execFilter} onChange={setExecFilter} />
          <Select options={outcomeOptions} value={outcomeFilter} onChange={setOutcomeFilter} />
        </div>
      </section>

      <DataTable
        data={filteredCalls}
        columns={columns}
        getRowKey={(row) => row.id}
        emptyIcon="phone-call"
        renderMobileCard={(row) => (
          <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">{row.entityName}</p>
                <p className="text-xs font-mono text-muted">{row.phoneNumber}</p>
              </div>
              <StatusBadge
                label={row.status}
                tone={row.status === "COMPLETED" ? "positive" : row.status === "MISSED" ? "danger" : "warning"}
              />
            </div>
            <p className="text-xs text-muted line-clamp-2">{row.notes}</p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line/60">
              <span className="text-[11px] text-muted tabular-metrics">{formatIstDateTime(row.startedAt)}</span>
              <div className="flex items-center gap-1.5">
                {row.isOrphan && (
                  <Button variant="lime" size="sm" onClick={() => setOrphanCall(row)}>
                    Convert Lead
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

      <DialerModal open={dialerOpen} onClose={() => setDialerOpen(false)} />
      <EditCallNotesModal call={editingCall} onClose={() => setEditingCall(null)} />
      <ConvertOrphanCallModal call={orphanCall} onClose={() => setOrphanCall(null)} />
    </div>
  );
}
