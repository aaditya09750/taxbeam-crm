import { DEFAULT_PIPELINE_STAGES } from "@/constants";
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
    const weeklyCallTrend = [
      { day: "Mon", calls: 14, connected: 10 },
      { day: "Tue", calls: 19, connected: 14 },
      { day: "Wed", calls: 17, connected: 12 },
      { day: "Thu", calls: 24, connected: 18 },
      { day: "Fri", calls: 21, connected: 16 },
      { day: "Sat", calls: 11, connected: 8 },
    ];

    return {
      totalLeads: MOCK_LEADS.length,
      totalCustomers: MOCK_CUSTOMERS.length,
      newLeadsToday: MOCK_LEADS.filter((l) => l.stageId === "stg-lead-new").length,
      pendingTasks: MOCK_TASKS.filter((t) => t.status !== "COMPLETED").length,
      overdueFollowUps: MOCK_FOLLOW_UPS.filter((f) => f.status === "OVERDUE").length,
      callsToday: MOCK_CALL_LOGS.length,
      connectedCallRate: Math.round(
        (MOCK_CALL_LOGS.filter((c) => c.status === "COMPLETED").length / MOCK_CALL_LOGS.length) * 100,
      ),
      conversionRate,
      pipelineValueInr,
      stageDistribution: leadStages.map((stage) => ({
        stageId: stage.id,
        stageName: stage.name,
        count: MOCK_LEADS.filter((l) => l.stageId === stage.id).length,
        tone: stage.colorTone,
      })),
      executiveStats: [],
      weeklyCallTrend,
      callTrendsByPeriod: {
        "24h": [
          { label: "9 AM", calls: 3, connected: 2 },
          { label: "11 AM", calls: 6, connected: 5 },
          { label: "1 PM", calls: 4, connected: 3 },
          { label: "3 PM", calls: 8, connected: 6 },
          { label: "5 PM", calls: 5, connected: 4 },
          { label: "7 PM", calls: 2, connected: 1 },
        ],
        "7d": weeklyCallTrend.map((d) => ({ label: d.day, calls: d.calls, connected: d.connected })),
        "30d": [
          { label: "Week 1", calls: 78, connected: 52 },
          { label: "Week 2", calls: 94, connected: 68 },
          { label: "Week 3", calls: 89, connected: 63 },
          { label: "Week 4", calls: 106, connected: 78 },
        ],
      },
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
