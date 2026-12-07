"use client";

import { useState } from "react";
import Link from "next/link";
import { APP_ROUTES, ROLE_LABELS } from "@/constants";
import { useDashboardQuery } from "@/hooks";
import { useSessionStore } from "@/stores";
import type { DashboardOverviewData, ExecutiveActivityStat } from "@/types";
import { Button, DataTable, Icon, SegmentTabs, type DataColumn } from "@/components/ui";
import { DashboardKpis } from "@/components/modules/dashboard/DashboardKpis";

const EXEC_COLUMNS: DataColumn<ExecutiveActivityStat>[] = [
  {
    key: "name",
    header: "Sales Executive",
    render: (row) => <span className="font-medium text-ink">{row.executiveName}</span>,
  },
  {
    key: "leads",
    header: "Leads",
    align: "center",
    render: (row) => <span className="tabular-metrics">{row.assignedLeads}</span>,
  },
  {
    key: "customers",
    header: "Customers",
    align: "center",
    render: (row) => <span className="tabular-metrics">{row.convertedCustomers}</span>,
  },
  {
    key: "calls",
    header: "Calls Made",
    align: "center",
    render: (row) => <span className="tabular-metrics">{row.callsMade}</span>,
  },
  {
    key: "tasks",
    header: "Tasks Done",
    align: "center",
    render: (row) => <span className="tabular-metrics text-positive font-medium">{row.tasksCompleted}</span>,
  },
  {
    key: "overdue",
    header: "Overdue",
    align: "center",
    render: (row) => (
      <span className={`tabular-metrics font-medium ${row.overdueFollowUps > 0 ? "text-danger" : "text-muted"}`}>
        {row.overdueFollowUps}
      </span>
    ),
  },
];

export function DashboardContent({ initialData }: { initialData: DashboardOverviewData }) {
  const { user } = useSessionStore();
  const { data: summary = initialData } = useDashboardQuery();
  const [period, setPeriod] = useState("7d");
  const maxStage = Math.max(1, ...summary.stageDistribution.map((s) => s.count));

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">CRM Overview</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-tint px-3 py-0.5 text-xs font-medium text-forest border border-lime-ring/50">
              <span className="size-1.5 rounded-full bg-lime border border-forest/30" />
              {user ? ROLE_LABELS[user.role] : "Workspace"}
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted">
            Daily overview of leads, Zoom Phone &amp; RingCentral calls, tasks, and follow-ups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href={APP_ROUTES.PIPELINE} className="w-full sm:w-auto">
            <Button variant="outline" className="w-full sm:w-auto">
              <Icon name="git-branch" size={16} />
              <span>View Pipeline</span>
            </Button>
          </Link>
          <Link href={APP_ROUTES.LEADS} className="w-full sm:w-auto">
            <Button variant="lime" className="w-full sm:w-auto">
              <Icon name="plus" size={16} />
              <span>Manage Leads</span>
            </Button>
          </Link>
        </div>
      </header>

      <DashboardKpis summary={summary} />

      {/* Stage Distribution & Weekly Call Volume Row (TaxBEAM Light Green visual cards) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="lg:col-span-5 rounded-[26px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-ink">Lead Stage Distribution</h2>
            <span className="text-xs text-muted tabular-metrics">{summary.totalLeads} active</span>
          </div>

          <div className="mt-5 space-y-3">
            {summary.stageDistribution.map((item) => {
              const pct = Math.round((item.count / maxStage) * 100);
              return (
                <div key={item.stageId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink-soft">{item.stageName}</span>
                    <span className="font-medium text-ink tabular-metrics">{item.count}</span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-lime to-forest/80 transition-all duration-500"
                      style={{ width: `${Math.max(item.count > 0 ? 12 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-7 rounded-[26px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] flex flex-col justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-medium text-ink">Call Activity Pulse</h2>
              <p className="text-xs text-muted">Zoom Phone &amp; RingCentral calls across this week</p>
            </div>
            <SegmentTabs
              value={period}
              onChange={setPeriod}
              options={[
                { value: "24h", label: "24h" },
                { value: "7d", label: "7d" },
                { value: "30d", label: "30d" },
              ]}
            />
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2.5 sm:grid-cols-6 items-end h-44 rounded-[20px] bg-gradient-to-b from-canvas/60 to-lime-tint/50 p-4 border border-line/70">
            {summary.weeklyCallTrend.map((day) => {
              const heightPct = Math.max(18, Math.round((day.calls / 26) * 100));
              return (
                <div key={day.day} className="flex h-full flex-col items-center justify-end gap-2">
                  <span className="text-[11px] font-medium text-forest tabular-metrics">{day.calls}</span>
                  <div
                    className="w-full max-w-10 rounded-t-[12px] rounded-b-sm bg-gradient-to-b from-lime to-lime-ring/70 border border-lime-ring/50"
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-[11px] text-muted">{day.day}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Executive Performance Scoreboard */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium text-ink">Sales Executive Overview</h2>
          <Link href={APP_ROUTES.REPORTS} className="text-xs font-medium text-forest hover:underline">
            Full Reports
          </Link>
        </div>
        <DataTable
          data={summary.executiveStats}
          columns={EXEC_COLUMNS}
          getRowKey={(row) => row.executiveId}
          renderMobileCard={(row) => (
            <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-ink">{row.executiveName}</p>
                <span className="rounded-full bg-lime-tint px-2.5 py-0.5 text-xs font-medium text-forest tabular-metrics">
                  {row.assignedLeads} Leads
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs text-muted">
                <div>
                  Calls: <strong className="text-ink tabular-metrics">{row.callsMade}</strong>
                </div>
                <div>
                  Done: <strong className="text-positive tabular-metrics">{row.tasksCompleted}</strong>
                </div>
                <div>
                  Overdue: <strong className="text-danger tabular-metrics">{row.overdueFollowUps}</strong>
                </div>
              </div>
            </div>
          )}
        />
      </section>
    </div>
  );
}
