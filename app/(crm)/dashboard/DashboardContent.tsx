"use client";

import Link from "next/link";
import { APP_ROUTES, ROLE_LABELS } from "@/constants";
import { useDashboardQuery } from "@/hooks";
import { useSessionStore } from "@/stores";
import type { DashboardOverviewData, ExecutiveActivityStat } from "@/types";
import { Button, DataTable, Icon, type DataColumn } from "@/components/ui";
import { TrendSparkline } from "@/components/ui/charts";
import {
  CallTerrainCard,
  DashboardKpis,
  PipelineHealthCard,
  PipelinePillarsCard,
  StageSplitMiniCard,
} from "@/components/modules/dashboard";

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
      <span className={`tabular-metrics font-medium ${row.overdueFollowUps > 0 ? "text-coral" : "text-muted"}`}>
        {row.overdueFollowUps}
      </span>
    ),
  },
  {
    key: "trend",
    header: "7-Day Pulse",
    align: "right",
    render: (row) => (
      <div className="flex justify-end">
        <TrendSparkline
          positive={row.overdueFollowUps === 0}
          data={row.weeklyPulse}
          seed={row.callsMade + row.assignedLeads * 1.4}
          className="block h-7 w-24"
        />
      </div>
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
            <h1 className="text-xl sm:text-2xl font-normal tracking-tight text-ink">CRM Overview</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-tint px-3 py-0.5 text-xs font-medium text-ink border border-lime-ring/50">
              <span className="size-1.5 rounded-full bg-lime border border-olive-stroke" />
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

      {/* Luminous Light-Mode Bento Row: Vertical Pillars | 3D Wireframe Terrain | Health & Stage Stack */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,2.2fr)_minmax(0,1.02fr)]">
        <div className="order-2 sm:col-span-1 lg:order-1 lg:col-span-4 xl:col-span-1 min-w-0">
          <PipelinePillarsCard
            items={summary.stageDistribution}
            overdueFollowUps={summary.overdueFollowUps}
            totalLeads={summary.totalLeads}
          />
        </div>

        <div className="order-1 sm:col-span-2 lg:order-2 lg:col-span-8 xl:col-span-1 min-w-0">
          <CallTerrainCard
            callTrendsByPeriod={summary.callTrendsByPeriod}
            callTrendsByProvider={summary.callTrendsByProvider}
            connectedCallRate={summary.connectedCallRate}
            pipelineValueInr={summary.pipelineValueInr}
          />
        </div>

        <div className="order-3 sm:col-span-1 lg:col-span-12 xl:col-span-1 grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-1 gap-3.5 min-w-0">
          <PipelineHealthCard summary={summary} />
          <StageSplitMiniCard items={summary.stageDistribution} totalLeads={summary.totalLeads} />
        </div>
      </div>

      {/* Executive Performance Scoreboard with 7-Day Trend Sparklines */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-normal tracking-tight text-ink">
            {user?.role === "SALES_EXECUTIVE" ? "My Performance Summary" : "Sales Executive Overview"}
          </h2>
          <Link href={APP_ROUTES.REPORTS} className="text-xs font-medium text-forest hover:underline">
            Full Reports
          </Link>
        </div>
        <DataTable
          data={summary.executiveStats}
          columns={EXEC_COLUMNS}
          getRowKey={(row) => row.executiveId}
          renderMobileCard={(row) => (
            <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-ink">{row.executiveName}</p>
                <span className="rounded-full bg-lime-tint px-2.5 py-0.5 text-xs font-medium text-ink tabular-metrics">
                  {row.assignedLeads} Leads
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="grid grid-cols-3 gap-2 text-xs text-muted flex-1">
                  <div>
                    Calls: <strong className="text-ink tabular-metrics">{row.callsMade}</strong>
                  </div>
                  <div>
                    Done: <strong className="text-positive tabular-metrics">{row.tasksCompleted}</strong>
                  </div>
                  <div>
                    Overdue: <strong className="text-coral tabular-metrics">{row.overdueFollowUps}</strong>
                  </div>
                </div>
                <TrendSparkline
                  positive={row.overdueFollowUps === 0}
                  data={row.weeklyPulse}
                  seed={row.callsMade + row.assignedLeads * 1.4}
                  className="block h-6 w-20 shrink-0"
                />
              </div>
            </div>
          )}
        />
      </section>
    </div>
  );
}
