"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { useDashboardQuery, useLeadSourcesQuery, useLeadsQuery, useTaxServicesQuery, useUsersQuery } from "@/hooks";
import { exportRowsToCsv, formatCurrencyInr } from "@/lib";
import type { ExecutiveActivityStat } from "@/types";
import {
  Button,
  DataTable,
  EmptyState,
  Icon,
  KpiCard,
  ModuleSkeleton,
  Select,
  StatusBadge,
  type DataColumn,
} from "@/components/ui";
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
          data={row.weeklyPulse}
          seed={row.callsMade + row.assignedLeads * 1.4}
          className="block h-7 w-24"
        />
      </div>
    ),
  },
];

export function ReportsContent() {
  const { data, isLoading, isError, error, refetch } = useDashboardQuery();
  const { data: leads = [] } = useLeadsQuery();
  const { data: users = [] } = useUsersQuery();
  const { data: sources = [] } = useLeadSourcesQuery();
  const { data: services = [] } = useTaxServicesQuery();
  const [ownerFilter, setOwnerFilter] = useState("all");

  const filteredStats = useMemo(() => {
    if (!data) return [];
    if (ownerFilter === "all") return data.executiveStats;
    return data.executiveStats.filter((e) => e.executiveId === ownerFilter);
  }, [data, ownerFilter]);

  const sourceBreakdown = useMemo(() => {
    const scopedLeads = ownerFilter === "all" ? leads : leads.filter((l) => l.assignedToId === ownerFilter);

    return sources.map((src) => {
      const items = scopedLeads.filter((l) => l.source === src.code);
      const won = items.filter((l) => Boolean(l.convertedCustomerId)).length;
      const valueInr = items.reduce((sum, l) => sum + (l.estimatedValueInr ?? 0), 0);
      return {
        code: src.code,
        label: src.active ? src.name : `${src.name} (Paused)`,
        total: items.length,
        won,
        valueInr,
      };
    });
  }, [leads, ownerFilter, sources]);

  const serviceBreakdown = useMemo(() => {
    const scopedLeads = ownerFilter === "all" ? leads : leads.filter((l) => l.assignedToId === ownerFilter);

    return services.map((srv) => {
      const items = scopedLeads.filter((l) => l.serviceCategory === srv.name);
      const won = items.filter((l) => Boolean(l.convertedCustomerId)).length;
      const valueInr = items.reduce((sum, l) => sum + (l.estimatedValueInr ?? 0), 0);
      return {
        code: srv.code,
        label: srv.name,
        total: items.length,
        won,
        valueInr,
      };
    });
  }, [leads, ownerFilter, services]);

  if (isLoading && !data) {
    return <ModuleSkeleton />;
  }

  if (isError && !data) {
    return (
      <EmptyState
        title="Unable to load reports hub"
        description={error instanceof Error ? error.message : "Verify permissions or retry."}
        icon="info"
        action={
          <Button variant="lime" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-normal tracking-tight text-ink">Reports &amp; Analytics Hub</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Team conversion funnel, source ROI, Zoom Phone / RingCentral output &amp; executive scorecards.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={APP_ROUTES.REPORTS_DAILY}>
            <Button variant="outline" size="sm">
              <Icon name="calendar-clock" size={14} />
              <span>Daily Analytics</span>
            </Button>
          </Link>
          <Link href={APP_ROUTES.REPORTS_EXECUTIVES}>
            <Button variant="outline" size="sm">
              <Icon name="users" size={14} />
              <span>Executive Scorecards</span>
            </Button>
          </Link>
          <div className="w-44">
            <Select
              value={ownerFilter}
              onChange={setOwnerFilter}
              options={[
                { value: "all", label: "All Executives" },
                ...users.filter((u) => u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name })),
              ]}
            />
          </div>
          <Button
            variant="lime"
            size="sm"
            onClick={() =>
              exportRowsToCsv(
                "taxbeam-executive-report.csv",
                filteredStats.map((e) => ({
                  Executive: e.executiveName,
                  Leads: e.assignedLeads,
                  Customers: e.convertedCustomers,
                  Calls: e.callsMade,
                  TasksCompleted: e.tasksCompleted,
                  OverdueFollowUps: e.overdueFollowUps,
                })),
              )
            }
          >
            <Icon name="download" size={15} />
            <span>Export CSV</span>
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Leads" value={data.totalLeads} icon="users" accent="lime" active />
        <KpiCard label="Converted Customers" value={data.totalCustomers} icon="briefcase" accent="positive" />
        <KpiCard
          label="Calls Logged"
          value={data.totalCalls ?? data.callsToday}
          icon="phone-call"
          hint={`${data.callsToday} today • ${data.connectedCallRate}% connected`}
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

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm sm:text-base font-medium text-ink">Lead Source ROI Contribution</h2>
            <p className="text-xs text-muted">Acquisition volume, won deals &amp; pipeline fee value by channel</p>
          </div>
          <StatusBadge label="Live Attribution" tone="lime" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sourceBreakdown.map((item) => (
            <div key={item.code} className="rounded-2xl border border-line bg-surface-muted/45 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink">{item.label}</span>
                <span className="text-xs font-medium text-forest tabular-metrics">{item.total} leads</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted tabular-metrics">
                <span>{item.won} won conversions</span>
                <span className="font-medium text-ink">{formatCurrencyInr(item.valueInr)}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm sm:text-base font-medium text-ink">Tax Service &amp; Fee Attribution</h2>
            <p className="text-xs text-muted">Live pipeline contribution across configured Tax Services</p>
          </div>
          <StatusBadge label="Dynamic Catalog" tone="forest" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {serviceBreakdown.map((item) => (
            <div key={item.code} className="rounded-2xl border border-line bg-surface-muted/45 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink truncate">{item.label}</span>
                <span className="shrink-0 text-xs font-medium text-forest tabular-metrics">{item.total}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted tabular-metrics">
                <span>{item.won} won</span>
                <span className="font-medium text-ink">{formatCurrencyInr(item.valueInr)}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <DataTable
        data={filteredStats}
        columns={REPORT_COLS}
        getRowKey={(row) => row.executiveId}
        renderMobileCard={(row) => (
          <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-ink">{row.executiveName}</p>
              <TrendSparkline
                positive={row.overdueFollowUps === 0}
                data={row.weeklyPulse}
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
