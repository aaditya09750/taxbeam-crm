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
import type { AppNotification, CustomerPortalOverview, DashboardOverviewData } from "@/types";

/**
 * Server-side data loaders used by Next.js Server Components (SSR).
 * During Stage 1 this serves typed fixture snapshots; in Stage 2 swap cleanly to Prisma.
 */
export const crmServerService = {
  async getDashboardSnapshot(): Promise<DashboardOverviewData> {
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
      connectedCallRate,
      conversionRate,
      pipelineHealthScore,
      pipelineValueInr,
      stageDistribution: leadStages.map((stage) => ({
        stageId: stage.id,
        stageName: stage.name,
        count: MOCK_LEADS.filter((l) => l.stageId === stage.id).length,
        tone: stage.colorTone,
      })),
      executiveStats: [],
      weeklyCallTrend: DEFAULT_WEEKLY_CALL_TREND,
      callTrendsByPeriod: DEFAULT_CALL_TRENDS,
    };
  },

  async getPortalOverviewForCustomer(): Promise<CustomerPortalOverview> {
    // Strictly returns ONLY customer-safe fields — zero internal notes/calls/tasks ever queried.
    return MOCK_PORTAL_OVERVIEW;
  },

  async getPortalNotifications(): Promise<AppNotification[]> {
    return MOCK_NOTIFICATIONS.filter((item) => item.recipientRole === "CUSTOMER");
  },
};
