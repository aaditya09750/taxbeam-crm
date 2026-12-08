"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { APP_ROUTES, ROLE_LABELS } from "@/constants";
import {
  useCallsQuery,
  useCustomersQuery,
  useDashboardQuery,
  useFollowUpsQuery,
  useLeadsQuery,
  useTasksQuery,
  useUsersQuery,
} from "@/hooks";
import { formatCurrencyInr } from "@/lib";
import { Button, EmptyState, KpiCard, ModuleSkeleton, Select, StatusBadge } from "@/components/ui";
import { TrendSparkline } from "@/components/ui/charts";

export function ExecutiveScorecardContent() {
  const { data: dashboard } = useDashboardQuery();
  const { data: users = [], isLoading: usersLoading, isError: usersError, error: usersErrObj, refetch: refetchUsers } =
    useUsersQuery();
  const { data: leads = [], isLoading: leadsLoading } = useLeadsQuery();
  const { data: customers = [] } = useCustomersQuery();
  const { data: calls = [] } = useCallsQuery();
  const { data: tasks = [] } = useTasksQuery();
  const { data: followUps = [] } = useFollowUpsQuery();

  const teamMembers = useMemo(
    () => users.filter((u) => u.active && u.role !== "CUSTOMER"),
    [users],
  );
  const [selectedUserId, setSelectedUserId] = useState("all");

  const pulseByExecId = useMemo(
    () => new Map((dashboard?.executiveStats ?? []).map((e) => [e.executiveId, e.weeklyPulse])),
    [dashboard?.executiveStats],
  );

  const scorecards = useMemo(() => {
    const scoped =
      selectedUserId === "all" ? teamMembers : teamMembers.filter((u) => u.id === selectedUserId);

    return scoped.map((exec) => {
      const execLeads = leads.filter((l) => l.assignedToId === exec.id);
      const execCusts = customers.filter((c) => c.assignedToId === exec.id);
      const execCalls = calls.filter((c) => c.executiveId === exec.id);
      const connected = execCalls.filter((c) => c.status === "COMPLETED").length;
      const connectRate = execCalls.length > 0 ? Math.round((connected / execCalls.length) * 100) : 0;
      const execTasksDone = tasks.filter((t) => t.assignedToId === exec.id && t.status === "COMPLETED").length;
      const overdue = followUps.filter((f) => f.assignedToId === exec.id && f.status === "OVERDUE").length;
      const pipelineValue = execLeads.reduce((sum, l) => sum + (l.estimatedValueInr ?? 0), 0);

      return {
        exec,
        leadsCount: execLeads.length,
        customersCount: execCusts.length,
        callsCount: execCalls.length,
        connectRate,
        tasksDone: execTasksDone,
        overdue,
        pipelineValue,
        weeklyPulse: pulseByExecId.get(exec.id),
      };
    });
  }, [teamMembers, selectedUserId, leads, customers, calls, tasks, followUps, pulseByExecId]);

  if ((usersLoading || leadsLoading) && teamMembers.length === 0) {
    return <ModuleSkeleton />;
  }

  if (usersError && teamMembers.length === 0) {
    return (
      <EmptyState
        title="Unable to load executive scorecards"
        description={usersErrObj instanceof Error ? usersErrObj.message : "Verify permissions or retry."}
        icon="info"
        action={
          <Button variant="lime" onClick={() => refetchUsers()}>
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
            <span className="text-ink font-medium">Executive Scorecards</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Sales Executive Scorecards</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Individual conversion, calling efficiency, SLA adherence &amp; managed fee portfolio.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-52">
            <Select
              value={selectedUserId}
              onChange={setSelectedUserId}
              options={[
                { value: "all", label: "All Active Team" },
                ...teamMembers.map((u) => ({ value: u.id, label: u.name })),
              ]}
            />
          </div>
          <Link href={APP_ROUTES.REPORTS_DAILY}>
            <Button variant="outline" size="sm">
              Daily Sheet
            </Button>
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <KpiCard label="Active Executives" value={teamMembers.length} icon="users" active accent="lime" />
        <KpiCard label="Total Managed Customers" value={customers.length} icon="briefcase" accent="positive" />
        <KpiCard label="Team Total Calls" value={calls.length} icon="phone-call" accent="neutral" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {scorecards.map((card) => (
          <div
            key={card.exec.id}
            className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-4"
          >
            <div className="flex items-start justify-between gap-2 border-b border-line pb-3">
              <div>
                <h2 className="text-base font-medium text-ink">{card.exec.name}</h2>
                <p className="text-xs text-muted">{card.exec.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={ROLE_LABELS[card.exec.role]} tone="lime" dot={false} />
                <TrendSparkline
                  positive={card.overdue === 0}
                  data={card.weeklyPulse}
                  seed={card.callsCount + card.leadsCount * 2}
                  className="block h-7 w-20"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 text-sm tabular-metrics">
              <div className="rounded-2xl bg-surface-muted/50 p-3">
                <p className="text-[11px] uppercase text-muted">Assigned Leads</p>
                <p className="mt-0.5 text-lg font-medium text-ink">{card.leadsCount}</p>
              </div>
              <div className="rounded-2xl bg-surface-muted/50 p-3">
                <p className="text-[11px] uppercase text-muted">Converted Clients</p>
                <p className="mt-0.5 text-lg font-medium text-positive">{card.customersCount}</p>
              </div>
              <div className="rounded-2xl bg-surface-muted/50 p-3">
                <p className="text-[11px] uppercase text-muted">Calls / Connect</p>
                <p className="mt-0.5 text-lg font-medium text-ink">
                  {card.callsCount} <span className="text-xs text-muted">({card.connectRate}%)</span>
                </p>
              </div>
              <div className="rounded-2xl bg-surface-muted/50 p-3">
                <p className="text-[11px] uppercase text-muted">Tasks Done</p>
                <p className="mt-0.5 text-lg font-medium text-forest">{card.tasksDone}</p>
              </div>
              <div className="rounded-2xl bg-surface-muted/50 p-3">
                <p className="text-[11px] uppercase text-muted">Overdue Follow-Ups</p>
                <p className={`mt-0.5 text-lg font-medium ${card.overdue > 0 ? "text-danger" : "text-ink"}`}>
                  {card.overdue}
                </p>
              </div>
              <div className="rounded-2xl bg-surface-muted/50 p-3">
                <p className="text-[11px] uppercase text-muted">Portfolio Value</p>
                <p className="mt-0.5 text-base font-medium text-ink">{formatCurrencyInr(card.pipelineValue)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
