"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { useCallsQuery, useFollowUpsQuery, useLeadsQuery, useTasksQuery, useUsersQuery } from "@/hooks";
import { exportRowsToCsv, formatIstDateTime, isSameCalendarDay } from "@/lib";
import {
  Button,
  DataTable,
  DateTimePicker,
  EmptyState,
  Icon,
  KpiCard,
  ModuleSkeleton,
  StatusBadge,
  type DataColumn,
} from "@/components/ui";

interface DailyExecutiveRow {
  executiveId: string;
  executiveName: string;
  callsCount: number;
  connectedCount: number;
  followUpsScheduled: number;
  followUpsCompleted: number;
  tasksCompleted: number;
}

export function DailyReportsContent() {
  const {
    data: calls = [],
    isLoading: callsLoading,
    isError: callsError,
    error: callsErrObj,
    refetch: refetchCalls,
  } = useCallsQuery();
  const { data: followUps = [], isLoading: fupsLoading } = useFollowUpsQuery();
  const { data: tasks = [], isLoading: tasksLoading } = useTasksQuery();
  const { data: leads = [] } = useLeadsQuery();
  const { data: users = [] } = useUsersQuery();

  const [selectedDateStr, setSelectedDateStr] = useState("");
  const targetDate = useMemo(() => (selectedDateStr ? new Date(selectedDateStr) : new Date()), [selectedDateStr]);

  const dayCalls = useMemo(
    () => calls.filter((c) => isSameCalendarDay(new Date(c.startedAt), targetDate)),
    [calls, targetDate],
  );
  const dayFollowUps = useMemo(
    () => followUps.filter((f) => isSameCalendarDay(new Date(f.scheduledAt), targetDate)),
    [followUps, targetDate],
  );
  const dayNewLeads = useMemo(
    () => leads.filter((l) => isSameCalendarDay(new Date(l.createdAt), targetDate)),
    [leads, targetDate],
  );

  const execRows: DailyExecutiveRow[] = useMemo(() => {
    const team = users.filter((u) => u.active && u.role !== "CUSTOMER");
    return team.map((exec) => {
      const eCalls = dayCalls.filter((c) => c.executiveId === exec.id);
      const eFollowUps = dayFollowUps.filter((f) => f.assignedToId === exec.id);
      const eTasksDone = tasks.filter(
        (t) =>
          t.assignedToId === exec.id &&
          t.status === "COMPLETED" &&
          t.completedAt &&
          isSameCalendarDay(new Date(t.completedAt), targetDate),
      );
      return {
        executiveId: exec.id,
        executiveName: exec.name,
        callsCount: eCalls.length,
        connectedCount: eCalls.filter((c) => c.status === "COMPLETED").length,
        followUpsScheduled: eFollowUps.length,
        followUpsCompleted: eFollowUps.filter((f) => f.status === "COMPLETED").length,
        tasksCompleted: eTasksDone.length,
      };
    });
  }, [users, dayCalls, dayFollowUps, tasks, targetDate]);

  const columns: DataColumn<DailyExecutiveRow>[] = [
    {
      key: "name",
      header: "Sales Executive",
      render: (row) => <span className="font-medium text-ink">{row.executiveName}</span>,
    },
    {
      key: "calls",
      header: "Calls Logged",
      align: "center",
      render: (row) => <span className="tabular-metrics">{row.callsCount}</span>,
    },
    {
      key: "connected",
      header: "Connected Calls",
      align: "center",
      render: (row) => <StatusBadge label={`${row.connectedCount} Connected`} tone="positive" dot={false} />,
    },
    {
      key: "followups",
      header: "Follow-Ups (Due / Done)",
      align: "center",
      render: (row) => (
        <span className="text-xs text-ink-soft tabular-metrics">
          {row.followUpsScheduled} due / {row.followUpsCompleted} done
        </span>
      ),
    },
    {
      key: "tasks",
      header: "Tasks Completed",
      align: "right",
      render: (row) => <span className="font-medium text-forest tabular-metrics">{row.tasksCompleted}</span>,
    },
  ];

  if ((callsLoading || fupsLoading || tasksLoading) && calls.length === 0 && followUps.length === 0) {
    return <ModuleSkeleton />;
  }

  if (callsError && calls.length === 0) {
    return (
      <EmptyState
        title="Unable to load daily activity report"
        description={callsErrObj instanceof Error ? callsErrObj.message : "Verify connection and retry."}
        icon="info"
        action={
          <Button variant="lime" onClick={() => refetchCalls()}>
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
          <div className="flex items-center gap-2 text-xs text-muted mb-1">
            <Link href={APP_ROUTES.REPORTS} className="hover:text-forest hover:underline">
              Reports Hub
            </Link>
            <span>/</span>
            <span className="text-ink font-medium">Daily Activity Sheet</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Daily Activity Report</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Day-level call output, follow-up adherence &amp; lead intake snapshot (
            {formatIstDateTime(targetDate.toISOString()).split(",")[0]}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-48">
            <DateTimePicker
              mode="date"
              value={selectedDateStr}
              onChange={setSelectedDateStr}
              placeholder="Today (Pick date)"
            />
          </div>
          <Button
            variant="lime"
            size="sm"
            onClick={() =>
              exportRowsToCsv(
                "taxbeam-daily-report.csv",
                execRows.map((row) => ({
                  Executive: row.executiveName,
                  CallsLogged: row.callsCount,
                  ConnectedCalls: row.connectedCount,
                  FollowUpsScheduled: row.followUpsScheduled,
                  FollowUpsCompleted: row.followUpsCompleted,
                  TasksCompleted: row.tasksCompleted,
                })),
              )
            }
          >
            <Icon name="download" size={14} />
            <span>Export Day CSV</span>
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="New Leads" value={dayNewLeads.length} icon="user-plus" active accent="lime" />
        <KpiCard label="Calls Logged" value={dayCalls.length} icon="phone-call" accent="neutral" />
        <KpiCard
          label="Connected"
          value={dayCalls.filter((c) => c.status === "COMPLETED").length}
          icon="check"
          accent="positive"
        />
        <KpiCard label="Follow-Ups Due" value={dayFollowUps.length} icon="calendar-clock" accent="warning" />
      </div>

      <DataTable
        data={execRows}
        columns={columns}
        getRowKey={(row) => row.executiveId}
        emptyIcon="calendar-clock"
        renderMobileCard={(row) => (
          <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-ink">{row.executiveName}</p>
              <StatusBadge label={`${row.connectedCount} Connected`} tone="positive" dot={false} />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-muted tabular-metrics">
              <span>
                Calls Logged: <strong className="text-ink">{row.callsCount}</strong>
              </span>
              <span>
                Follow-Ups Due: <strong className="text-ink">{row.followUpsScheduled}</strong>
              </span>
              <span>
                Follow-Ups Done: <strong className="text-positive">{row.followUpsCompleted}</strong>
              </span>
              <span>
                Tasks Done: <strong className="text-forest">{row.tasksCompleted}</strong>
              </span>
            </div>
          </div>
        )}
      />
    </div>
  );
}
