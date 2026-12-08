import { buildLeadScopeWhere, prisma, type AuthenticatedSession } from "@/lib/server";
import type { CallTrendPoint, DashboardOverviewData, ExecutiveActivityStat } from "@/types";

export const reportServerService = {
  async getDashboardOverview(session: AuthenticatedSession): Promise<DashboardOverviewData> {
    const isAdmin = session.role === "SUPER_ADMIN";
    const leadScope = buildLeadScopeWhere(session);
    const ownerScope = isAdmin ? {} : { assignedToId: session.id };
    const callScope = isAdmin ? {} : { executiveId: session.id };

    const [leads, customers, stages, tasks, followUps, calls, users] = await Promise.all([
      prisma.lead.findMany({ where: leadScope }),
      prisma.customer.findMany({ where: ownerScope }),
      prisma.pipelineStage.findMany({ where: { scope: "LEAD" }, orderBy: { order: "asc" } }),
      prisma.task.findMany({ where: ownerScope }),
      prisma.followUp.findMany({ where: ownerScope }),
      prisma.callLog.findMany({ where: callScope, orderBy: { startedAt: "asc" } }),
      prisma.user.findMany({
        where: isAdmin
          ? { active: true, role: { in: ["SUPER_ADMIN", "SALES_EXECUTIVE"] } }
          : { id: session.id },
        orderBy: [{ createdAt: "asc" }, { name: "asc" }],
      }),
    ]);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const pipelineValueInr = leads.reduce((sum, l) => sum + (l.estimatedValueInr ?? 0), 0);
    const totalEntities = leads.length + customers.length;
    const conversionRate = totalEntities > 0 ? Math.round((customers.length / totalEntities) * 100) : 0;

    const connectedCount = calls.filter((c) => c.status === "COMPLETED").length;
    const connectedCallRate = calls.length > 0 ? Math.round((connectedCount / calls.length) * 100) : 0;

    const overdueFollowUps = followUps.filter(
      (f) => f.status === "OVERDUE" || (f.status === "UPCOMING" && f.scheduledAt.getTime() < now.getTime()),
    ).length;

    const overduePenalty = Math.min(24, overdueFollowUps * 8);
    const pipelineHealthScore = Math.max(
      18,
      Math.min(98, Math.round(48 + connectedCallRate * 0.35 + conversionRate * 0.45 - overduePenalty)),
    );

    const newLeadsToday = leads.filter((l) => l.createdAt >= startOfToday).length;
    const callsToday = calls.filter((c) => c.startedAt >= startOfToday).length;

    const executiveStats: ExecutiveActivityStat[] = users.map((exec) => ({
      executiveId: exec.id,
      executiveName: exec.name,
      assignedLeads: leads.filter((l) => l.assignedToId === exec.id).length,
      convertedCustomers: customers.filter((c) => c.assignedToId === exec.id).length,
      callsMade: calls.filter((c) => c.executiveId === exec.id).length,
      tasksCompleted: tasks.filter((t) => t.assignedToId === exec.id && t.status === "COMPLETED").length,
      overdueFollowUps: followUps.filter(
        (f) =>
          f.assignedToId === exec.id &&
          (f.status === "OVERDUE" || (f.status === "UPCOMING" && f.scheduledAt.getTime() < now.getTime())),
      ).length,
    }));

    const dayBuckets = new Map<string, CallTrendPoint>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const label = new Intl.DateTimeFormat("en-IN", { weekday: "short" }).format(d);
      dayBuckets.set(d.toISOString().slice(0, 10), { label, calls: 0, connected: 0 });
    }
    for (const c of calls) {
      const key = c.startedAt.toISOString().slice(0, 10);
      const bucket = dayBuckets.get(key);
      if (bucket) {
        bucket.calls += 1;
        if (c.status === "COMPLETED") bucket.connected += 1;
      }
    }

    const dailyPoints = Array.from(dayBuckets.values());
    const weeklyCallTrend = dailyPoints.map((p) => ({
      day: p.label,
      calls: p.calls,
      connected: p.connected,
    }));

    const hourBuckets: CallTrendPoint[] = ["9 AM", "11 AM", "1 PM", "3 PM", "5 PM", "7 PM"].map(
      (label, index) => {
        const slotCalls = calls.filter(
          (c) => c.startedAt >= startOfToday && Math.floor(c.startedAt.getHours() / 4) === index,
        );
        return {
          label,
          calls: slotCalls.length,
          connected: slotCalls.filter((c) => c.status === "COMPLETED").length,
        };
      },
    );

    const monthPoints: CallTrendPoint[] = [0, 1, 2, 3].map((wk) => {
      const end = now.getTime() - wk * 7 * 86400000;
      const start = end - 7 * 86400000;
      const wkCalls = calls.filter((c) => c.startedAt.getTime() >= start && c.startedAt.getTime() < end);
      return {
        label: `Week ${4 - wk}`,
        calls: wkCalls.length,
        connected: wkCalls.filter((c) => c.status === "COMPLETED").length,
      };
    }).reverse();

    return {
      totalLeads: leads.length,
      totalCustomers: customers.length,
      newLeadsToday,
      pendingTasks: tasks.filter((t) => t.status !== "COMPLETED").length,
      overdueFollowUps,
      callsToday,
      connectedCallRate,
      conversionRate,
      pipelineHealthScore,
      pipelineValueInr,
      stageDistribution: stages.map((st) => ({
        stageId: st.id,
        stageName: st.name,
        count: leads.filter((l) => l.stageId === st.id).length,
        tone: st.colorTone,
      })),
      executiveStats,
      weeklyCallTrend,
      callTrendsByPeriod: {
        "24h": hourBuckets,
        "7d": dailyPoints,
        "30d": monthPoints,
      },
    };
  },
};
