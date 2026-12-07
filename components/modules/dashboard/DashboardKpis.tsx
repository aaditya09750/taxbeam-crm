import { KpiCard } from "@/components/ui";
import type { DashboardOverviewData } from "@/types";

export function DashboardKpis({ summary }: { summary: DashboardOverviewData }) {
  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
      <KpiCard
        label="Total Leads"
        value={summary.totalLeads}
        hint={`${summary.newLeadsToday} untouched`}
        icon="users"
        accent="lime"
        active
      />
      <KpiCard
        label="Customers"
        value={summary.totalCustomers}
        hint="Active client accounts"
        icon="briefcase"
        accent="positive"
      />
      <KpiCard label="Pending Tasks" value={summary.pendingTasks} hint="Across active team" icon="check-square" />
      <KpiCard
        label="Overdue Follow-Ups"
        value={summary.overdueFollowUps}
        hint="Needs immediate call"
        icon="calendar-clock"
        accent={summary.overdueFollowUps > 0 ? "danger" : "neutral"}
      />
      <KpiCard
        label="Calls Today"
        value={summary.callsToday}
        hint={`${summary.connectedCallRate}% connected rate`}
        icon="phone-call"
      />
    </section>
  );
}
