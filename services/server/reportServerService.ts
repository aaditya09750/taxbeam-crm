import { toLocalDateKey } from "@/lib";
import { buildLeadScopeWhere, prisma, type AuthenticatedSession } from "@/lib/server";
import type {
  CallProviderTrendKey,
  CallTrendPeriod,
  CallTrendPoint,
  DashboardOverviewData,
  ExecutiveActivityStat,
} from "@/types";

const HOUR_SLOT_LABELS = ["9 AM", "11 AM", "1 PM", "3 PM", "5 PM", "7 PM"] as const;

function resolveHourSlotIndex(hour: number): number {
  if (hour < 11) return 0;
  if (hour < 13) return 1;
  if (hour < 15) return 2;
  if (hour < 17) return 3;
  if (hour < 19) return 4;
  return 5;
}

function buildCallTrendBuckets(
  scopedCalls: Array<{ startedAt: Date; status: string }>,
  now: Date,
  startOfToday: Date,
  daySlots: Array<{ key: string; label: string }>,
): Record<CallTrendPeriod, CallTrendPoint[]> {
  const dayBuckets = new Map<string, CallTrendPoint>(
    daySlots.map((slot) => [slot.key, { label: slot.label, calls: 0, connected: 0 }]),
  );

  const hourBuckets: CallTrendPoint[] = HOUR_SLOT_LABELS.map((label) => ({
    label,
    calls: 0,
    connected: 0,
  }));

  for (const call of scopedCalls) {
    const isConnected = call.status === "COMPLETED";
    const key = toLocalDateKey(call.startedAt);
    const dayBucket = dayBuckets.get(key);
    if (dayBucket) {
      dayBucket.calls += 1;
      if (isConnected) dayBucket.connected += 1;
    }

    if (call.startedAt >= startOfToday) {
      const slot = hourBuckets[resolveHourSlotIndex(call.startedAt.getHours())];
      if (slot) {
        slot.calls += 1;
        if (isConnected) slot.connected += 1;
      }
    }
  }

  const dailyPoints = Array.from(dayBuckets.values());
  const monthPoints: CallTrendPoint[] = [3, 2, 1, 0].map((wk, idx) => {
    const end = now.getTime() - wk * 7 * 86400000;
    const start = end - 7 * 86400000;
    const wkCalls = scopedCalls.filter((c) => {
      const t = c.startedAt.getTime();
      return t >= start && (wk === 0 ? t <= end : t < end);
    });
    return {
      label: `Week ${idx + 1}`,
      calls: wkCalls.length,
      connected: wkCalls.filter((c) => c.status === "COMPLETED").length,
    };
  });

  return {
    "24h": hourBuckets,
    "7d": dailyPoints,
    "30d": monthPoints,
  };
}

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
        where: isAdmin ? { active: true, role: { in: ["SUPER_ADMIN", "SALES_EXECUTIVE"] } } : { id: session.id },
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

    const daySlots: Array<{ key: string; label: string }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      daySlots.push({
        key: toLocalDateKey(d),
        label: new Intl.DateTimeFormat("en-IN", { weekday: "short" }).format(d),
      });
    }

    const executiveStats: ExecutiveActivityStat[] = users.map((exec) => {
      const execCalls = calls.filter((c) => c.executiveId === exec.id);
      const execLeads = leads.filter((l) => l.assignedToId === exec.id);
      const execTasksDone = tasks.filter((t) => t.assignedToId === exec.id && t.status === "COMPLETED");
      const weeklyPulse = daySlots.map(({ key }) => {
        const dayCalls = execCalls.filter((c) => toLocalDateKey(c.startedAt) === key).length;
        const dayLeads = execLeads.filter((l) => toLocalDateKey(l.createdAt) === key).length;
        const dayTasks = execTasksDone.filter((t) => t.completedAt && toLocalDateKey(t.completedAt) === key).length;
        return dayCalls + dayLeads + dayTasks;
      });

      return {
        executiveId: exec.id,
        executiveName: exec.name,
        assignedLeads: execLeads.length,
        convertedCustomers: customers.filter((c) => c.assignedToId === exec.id).length,
        callsMade: execCalls.length,
        tasksCompleted: execTasksDone.length,
        overdueFollowUps: followUps.filter(
          (f) =>
            f.assignedToId === exec.id &&
            (f.status === "OVERDUE" || (f.status === "UPCOMING" && f.scheduledAt.getTime() < now.getTime())),
        ).length,
        weeklyPulse,
      };
    });

    const callTrendsByProvider: Record<CallProviderTrendKey, Record<CallTrendPeriod, CallTrendPoint[]>> = {
      ALL: buildCallTrendBuckets(calls, now, startOfToday, daySlots),
      ZOOM_PHONE: buildCallTrendBuckets(
        calls.filter((c) => c.provider === "ZOOM_PHONE"),
        now,
        startOfToday,
        daySlots,
      ),
      RINGCENTRAL: buildCallTrendBuckets(
        calls.filter((c) => c.provider === "RINGCENTRAL"),
        now,
        startOfToday,
        daySlots,
      ),
    };

    const weeklyCallTrend = callTrendsByProvider.ALL["7d"].map((p) => ({
      day: p.label,
      calls: p.calls,
      connected: p.connected,
    }));

    return {
      totalLeads: leads.length,
      totalCustomers: customers.length,
      newLeadsToday,
      pendingTasks: tasks.filter((t) => t.status !== "COMPLETED").length,
      overdueFollowUps,
      callsToday,
      totalCalls: calls.length,
      connectedCallRate,
      conversionRate,
      pipelineHealthScore,
      pipelineValueInr,
      stageDistribution: stages.map((st) => {
        const stageLeads = leads.filter((l) => l.stageId === st.id);
        return {
          stageId: st.id,
          stageName: st.name,
          count: stageLeads.length,
          tone: st.colorTone,
          valueInr: stageLeads.reduce((sum, l) => sum + (l.estimatedValueInr ?? 0), 0),
        };
      }),
      executiveStats,
      weeklyCallTrend,
      callTrendsByPeriod: callTrendsByProvider.ALL,
      callTrendsByProvider,
    };
  },
};
