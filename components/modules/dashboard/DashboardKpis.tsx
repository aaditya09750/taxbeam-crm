import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { KpiCard } from "@/components/ui";
import type { DashboardOverviewData } from "@/types";

export function DashboardKpis({ summary }: { summary: DashboardOverviewData }) {
  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
      <Link href={APP_ROUTES.LEADS} className="block min-w-0 transition-transform hover:-translate-y-0.5">
        <KpiCard
          label="Total Leads"
          value={summary.totalLeads}
          hint={`${summary.newLeadsToday} untouched`}
          icon="users"
          accent="lime"
          active
          className="h-full hover:border-lime-ring"
        />
      </Link>
      <Link href={APP_ROUTES.CUSTOMERS} className="block min-w-0 transition-transform hover:-translate-y-0.5">
        <KpiCard
          label="Customers"
          value={summary.totalCustomers}
          hint={`${summary.conversionRate}% conversion`}
          icon="briefcase"
          accent="positive"
          className="h-full hover:border-lime-ring/70"
        />
      </Link>
      <Link href={APP_ROUTES.TASKS} className="block min-w-0 transition-transform hover:-translate-y-0.5">
        <KpiCard
          label="Pending Tasks"
          value={summary.pendingTasks}
          hint="Across active team"
          icon="check-square"
          className="h-full hover:border-lime-ring/70"
        />
      </Link>
      <Link href={APP_ROUTES.FOLLOW_UPS} className="block min-w-0 transition-transform hover:-translate-y-0.5">
        <KpiCard
          label="Overdue Follow-Ups"
          value={summary.overdueFollowUps}
          hint={summary.overdueFollowUps > 0 ? "Needs immediate call" : "All caught up"}
          icon="calendar-clock"
          accent={summary.overdueFollowUps > 0 ? "danger" : "neutral"}
          className="h-full hover:border-lime-ring/70"
        />
      </Link>
      <Link href={APP_ROUTES.CALLS} className="block min-w-0 transition-transform hover:-translate-y-0.5">
        <KpiCard
          label="Calls Today"
          value={summary.callsToday}
          hint={`${summary.connectedCallRate}% connected rate`}
          icon="phone-call"
          className="h-full hover:border-lime-ring/70"
        />
      </Link>
    </section>
  );
}
