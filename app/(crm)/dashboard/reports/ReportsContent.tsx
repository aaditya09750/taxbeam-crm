"use client";

import { useDashboardQuery } from "@/hooks";
import { exportRowsToCsv } from "@/lib";
import type { ExecutiveActivityStat } from "@/types";
import { Button, DataTable, Icon, KpiCard, type DataColumn } from "@/components/ui";
import { GreenTrendChart, TrendSparkline } from "@/components/ui/charts";
import { StageDistributionCard } from "@/components/modules/dashboard";

const REPORT_COLS: DataColumn<ExecutiveActivityStat>[] = [
  {
    key: "exec",
    header: "Sales Executive",
    render: (row) => <span className="font-medium text-ink">{row.executiveName}</span>,
  },
  {
    key: "leads",
    header: "Assigned Leads",
    align: "center",
    render: (row) => <span className="tabular-metrics">{row.assignedLeads}</span>,
  },
  {
    key: "cust",
    header: "Customers",
    align: "center",
    render: (row) => <span className="tabular-metrics">{row.convertedCustomers}</span>,
  },
  {
    key: "calls",
    header: "Calls",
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
    header: "Overdue Follow-Ups",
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
          seed={row.callsMade + row.assignedLeads * 1.4}
          className="block h-7 w-24"
        />
      </div>
    ),
  },
];

export function ReportsContent() {
  const { data } = useDashboardQuery();

  if (!data) return null;

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-normal tracking-tight text-ink">Reports &amp; Executive Analytics</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Team conversion funnel, Zoom Phone / RingCentral activity &amp; executive scorecards.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() =>
            exportRowsToCsv(
              "taxbeam-executive-report.csv",
              data.executiveStats.map((e) => ({
                Executive: e.executiveName,
                Leads: e.assignedLeads,
                Customers: e.convertedCustomers,
                Calls: e.callsMade,
                TasksCompleted: e.tasksCompleted,
                OverdueFollowUps: e.overdueFollowUps,
              })),
            )
          }
          className="w-full sm:w-auto"
        >
          <Icon name="download" size={15} />
          <span>Export Team CSV</span>
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Leads" value={data.totalLeads} icon="users" accent="lime" active />
        <KpiCard label="Converted Customers" value={data.totalCustomers} icon="briefcase" accent="positive" />
        <KpiCard
          label="Calls Logged"
          value={data.callsToday}
          icon="phone-call"
          hint={`${data.connectedCallRate}% connected`}
        />
        <KpiCard
          label="Overdue Follow-Ups"
          value={data.overdueFollowUps}
          icon="calendar-clock"
          accent={data.overdueFollowUps > 0 ? "danger" : "neutral"}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5 min-w-0">
          <StageDistributionCard
            items={data.stageDistribution}
            totalLeads={data.totalLeads}
            conversionRate={data.conversionRate}
            pipelineValueInr={data.pipelineValueInr}
          />
        </div>
        <section className="lg:col-span-7 min-w-0 rounded-[26px] border border-line/90 bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-normal tracking-tight text-ink">Weekly Calling Output</h2>
              <p className="text-xs text-muted">Outbound volume vs. connected tax consultations</p>
            </div>
            <span className="rounded-full bg-lime-tint px-2.5 py-0.5 text-[11px] font-medium text-ink border border-lime-ring/50 tabular-metrics">
              {data.connectedCallRate}% Avg Connect
            </span>
          </div>
          <GreenTrendChart data={data.weeklyCallTrend} />
        </section>
      </div>

      <DataTable
        data={data.executiveStats}
        columns={REPORT_COLS}
        getRowKey={(row) => row.executiveId}
        renderMobileCard={(row) => (
          <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-ink">{row.executiveName}</p>
              <TrendSparkline
                positive={row.overdueFollowUps === 0}
                seed={row.callsMade + row.assignedLeads * 1.4}
                className="block h-6 w-20 shrink-0"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-muted tabular-metrics">
              <span>
                Assigned Leads: <strong className="text-ink">{row.assignedLeads}</strong>
              </span>
              <span>
                Customers: <strong className="text-positive">{row.convertedCustomers}</strong>
              </span>
              <span>
                Calls: <strong className="text-ink">{row.callsMade}</strong>
              </span>
              <span>
                Overdue: <strong className="text-coral">{row.overdueFollowUps}</strong>
              </span>
            </div>
          </div>
        )}
      />
    </div>
  );
}
