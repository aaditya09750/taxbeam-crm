"use client";

import Link from "next/link";
import { APP_ROUTES, ROLE_LABELS } from "@/constants";
import { useDashboardQuery } from "@/hooks";
import { useSessionStore } from "@/stores";
import type { DashboardOverviewData, ExecutiveActivityStat } from "@/types";
import { Button, DataTable, Icon, type DataColumn } from "@/components/ui";
import { CallActivityCard, StageDistributionCard } from "@/components/modules/dashboard";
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

      {/* Stage Distribution & Interactive Recharts Call Activity Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5 min-w-0">
          <StageDistributionCard
            items={summary.stageDistribution}
            totalLeads={summary.totalLeads}
            conversionRate={summary.conversionRate}
            pipelineValueInr={summary.pipelineValueInr}
          />
        </div>

        <div className="lg:col-span-7 min-w-0">
          <CallActivityCard
            callTrendsByPeriod={summary.callTrendsByPeriod}
            connectedCallRate={summary.connectedCallRate}
          />
        </div>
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
