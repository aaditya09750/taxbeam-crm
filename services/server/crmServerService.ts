import { DEFAULT_CALL_TRENDS, DEFAULT_PIPELINE_STAGES, DEFAULT_WEEKLY_CALL_TREND } from "@/constants";
import {
  MOCK_CALL_LOGS,
  MOCK_CUSTOMERS,
  MOCK_FOLLOW_UPS,
  MOCK_LEADS,
  MOCK_NOTIFICATIONS,
  MOCK_PORTAL_OVERVIEW,
  MOCK_TASKS,
} from "@/data";
import { prisma } from "@/lib/server";
import type { AppNotification, CustomerPortalOverview, DashboardOverviewData } from "@/types";

export const crmServerService = {
  async getDashboardSnapshot(): Promise<DashboardOverviewData> {
    if (process.env.NEXT_PUBLIC_DATA_MODE === "api") {
      try {
        const [leadCount, customerCount, callCount, rawStages] = await Promise.all([
          prisma.lead.count(),
          prisma.customer.count(),
          prisma.callLog.count(),
          prisma.pipelineStage.findMany({ where: { scope: "LEAD" }, orderBy: { order: "asc" } }),
        ]);
        const stageList: Array<{ id: string; name: string; colorTone: string; isDefault: boolean }> = rawStages;
        const newStage = stageList.find((s) => s.isDefault) ?? stageList[0];
        return {
          totalLeads: leadCount,
          totalCustomers: customerCount,
          newLeadsToday: newStage ? await prisma.lead.count({ where: { stageId: newStage.id } }) : 0,
          pendingTasks: await prisma.task.count({ where: { status: { not: "COMPLETED" } } }),
          overdueFollowUps: await prisma.followUp.count({ where: { status: "OVERDUE" } }),
          callsToday: callCount,
          totalCalls: callCount,
          connectedCallRate: 0,
          conversionRate:
            leadCount + customerCount > 0 ? Math.round((customerCount / (leadCount + customerCount)) * 100) : 0,
          pipelineHealthScore: 72,
          pipelineValueInr: 0,
          stageDistribution: stageList.map((stage) => ({
            stageId: stage.id,
            stageName: stage.name,
            count: 0,
            tone: stage.colorTone,
          })),
          executiveStats: [],
          weeklyCallTrend: DEFAULT_WEEKLY_CALL_TREND,
          callTrendsByPeriod: DEFAULT_CALL_TRENDS,
        };
      } catch {
        // Fallback safely if SSR renders before seed completes
      }
    }

    const leadStages = DEFAULT_PIPELINE_STAGES.filter((s) => s.scope === "LEAD");
    const pipelineValueInr = MOCK_LEADS.reduce((sum, l) => sum + (l.estimatedValueInr ?? 0), 0);
    const totalEntities = MOCK_LEADS.length + MOCK_CUSTOMERS.length;
    const conversionRate = totalEntities > 0 ? Math.round((MOCK_CUSTOMERS.length / totalEntities) * 100) : 0;
    const connectedCallRate = Math.round(
      (MOCK_CALL_LOGS.filter((c) => c.status === "COMPLETED").length / MOCK_CALL_LOGS.length) * 100,
    );
    const overdueFollowUps = MOCK_FOLLOW_UPS.filter((f) => f.status === "OVERDUE").length;
    const overduePenalty = Math.min(24, overdueFollowUps * 8);
    const pipelineHealthScore = Math.max(
      18,
      Math.min(98, Math.round(48 + connectedCallRate * 0.35 + conversionRate * 0.45 - overduePenalty)),
    );

    return {
      totalLeads: MOCK_LEADS.length,
      totalCustomers: MOCK_CUSTOMERS.length,
      newLeadsToday: MOCK_LEADS.filter((l) => l.stageId === "stg-lead-new").length,
      pendingTasks: MOCK_TASKS.filter((t) => t.status !== "COMPLETED").length,
      overdueFollowUps,
      callsToday: MOCK_CALL_LOGS.length,
      totalCalls: MOCK_CALL_LOGS.length,
      connectedCallRate,
      conversionRate,
      pipelineHealthScore,
      pipelineValueInr,
      stageDistribution: leadStages.map((stage) => {
        const stageLeads = MOCK_LEADS.filter((l) => l.stageId === stage.id);
        return {
          stageId: stage.id,
          stageName: stage.name,
          count: stageLeads.length,
          tone: stage.colorTone,
          valueInr: stageLeads.reduce((sum, l) => sum + (l.estimatedValueInr ?? 0), 0),
        };
      }),
      executiveStats: [],
      weeklyCallTrend: DEFAULT_WEEKLY_CALL_TREND,
      callTrendsByPeriod: DEFAULT_CALL_TRENDS,
    };
  },

  async getPortalOverviewForCustomer(): Promise<CustomerPortalOverview> {
    return MOCK_PORTAL_OVERVIEW;
  },

  async getPortalNotifications(): Promise<AppNotification[]> {
    return MOCK_NOTIFICATIONS.filter((item) => item.recipientRole === "CUSTOMER");
  },
};
