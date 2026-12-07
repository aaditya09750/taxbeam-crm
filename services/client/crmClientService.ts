import {
  DEFAULT_BRAND_SETTINGS,
  DEFAULT_CALL_TRENDS,
  DEFAULT_PIPELINE_STAGES,
  DEFAULT_WEEKLY_CALL_TREND,
} from "@/constants";
import {
  MOCK_ACTIVITIES,
  MOCK_CALLING_CONNECTIONS,
  MOCK_CALL_LOGS,
  MOCK_CUSTOMERS,
  MOCK_FOLLOW_UPS,
  MOCK_LEADS,
  MOCK_MANAGED_USERS,
  MOCK_NOTIFICATIONS,
  MOCK_PORTAL_OVERVIEW,
  MOCK_STAGE_HISTORY,
  MOCK_TASKS,
} from "@/data";
import { TB_STORAGE_KEYS, readStorageJson, writeStorageJson } from "@/lib/mockStorage";
import type {
  ActivityEntry,
  AppNotification,
  BrandSettings,
  CallLog,
  CallingConnection,
  Customer,
  CustomerPortalOverview,
  DashboardOverviewData,
  FollowUpItem,
  Lead,
  ManagedUser,
  PipelineStage,
  StageChangeLog,
  TaskItem,
} from "@/types";

export const crmClientService = {
  getLeads: () => readStorageJson<Lead[]>(TB_STORAGE_KEYS.LEADS, MOCK_LEADS),
  saveLeads: (items: Lead[]) => writeStorageJson(TB_STORAGE_KEYS.LEADS, items),

  getCustomers: () => readStorageJson<Customer[]>(TB_STORAGE_KEYS.CUSTOMERS, MOCK_CUSTOMERS),
  saveCustomers: (items: Customer[]) => writeStorageJson(TB_STORAGE_KEYS.CUSTOMERS, items),

  getStages: () => readStorageJson<PipelineStage[]>(TB_STORAGE_KEYS.STAGES, DEFAULT_PIPELINE_STAGES),
  saveStages: (items: PipelineStage[]) => writeStorageJson(TB_STORAGE_KEYS.STAGES, items),

  getStageHistory: () => readStorageJson<StageChangeLog[]>(TB_STORAGE_KEYS.STAGE_HISTORY, MOCK_STAGE_HISTORY),
  saveStageHistory: (items: StageChangeLog[]) => writeStorageJson(TB_STORAGE_KEYS.STAGE_HISTORY, items),

  getCallLogs: () => readStorageJson<CallLog[]>(TB_STORAGE_KEYS.CALL_LOGS, MOCK_CALL_LOGS),
  saveCallLogs: (items: CallLog[]) => writeStorageJson(TB_STORAGE_KEYS.CALL_LOGS, items),

  getCallingConnections: () =>
    readStorageJson<CallingConnection[]>(TB_STORAGE_KEYS.CALLING_CONNECTIONS, MOCK_CALLING_CONNECTIONS),
  saveCallingConnections: (items: CallingConnection[]) => writeStorageJson(TB_STORAGE_KEYS.CALLING_CONNECTIONS, items),

  getTasks: () => readStorageJson<TaskItem[]>(TB_STORAGE_KEYS.TASKS, MOCK_TASKS),
  saveTasks: (items: TaskItem[]) => writeStorageJson(TB_STORAGE_KEYS.TASKS, items),

  getFollowUps: () => readStorageJson<FollowUpItem[]>(TB_STORAGE_KEYS.FOLLOW_UPS, MOCK_FOLLOW_UPS),
  saveFollowUps: (items: FollowUpItem[]) => writeStorageJson(TB_STORAGE_KEYS.FOLLOW_UPS, items),

  getNotifications: () => readStorageJson<AppNotification[]>(TB_STORAGE_KEYS.NOTIFICATIONS, MOCK_NOTIFICATIONS),
  saveNotifications: (items: AppNotification[]) => writeStorageJson(TB_STORAGE_KEYS.NOTIFICATIONS, items),

  getActivities: () => readStorageJson<ActivityEntry[]>(TB_STORAGE_KEYS.ACTIVITIES, MOCK_ACTIVITIES),
  saveActivities: (items: ActivityEntry[]) => writeStorageJson(TB_STORAGE_KEYS.ACTIVITIES, items),

  getUsers: () => readStorageJson<ManagedUser[]>(TB_STORAGE_KEYS.USERS, MOCK_MANAGED_USERS),
  saveUsers: (items: ManagedUser[]) => writeStorageJson(TB_STORAGE_KEYS.USERS, items),

  getBranding: () => readStorageJson<BrandSettings>(TB_STORAGE_KEYS.BRANDING, DEFAULT_BRAND_SETTINGS),
  saveBranding: (item: BrandSettings) => writeStorageJson(TB_STORAGE_KEYS.BRANDING, item),

  getPortalOverview: () =>
    readStorageJson<CustomerPortalOverview>(TB_STORAGE_KEYS.PORTAL_OVERVIEW, MOCK_PORTAL_OVERVIEW),

  getDashboardSummary(): DashboardOverviewData {
    const leads = this.getLeads();
    const customers = this.getCustomers();
    const stages = this.getStages().filter((s) => s.scope === "LEAD");
    const tasks = this.getTasks();
    const followUps = this.getFollowUps();
    const calls = this.getCallLogs();
    const execs = this.getUsers().filter((u) => u.role === "SALES_EXECUTIVE");

    const pipelineValueInr = leads.reduce((sum, l) => sum + (l.estimatedValueInr ?? 0), 0);
    const totalEntities = leads.length + customers.length;
    const conversionRate = totalEntities > 0 ? Math.round((customers.length / totalEntities) * 100) : 0;
    const connectedCallRate = calls.length
      ? Math.round((calls.filter((c) => c.status === "COMPLETED").length / calls.length) * 100)
      : 0;
    const overdueFollowUps = followUps.filter((f) => f.status === "OVERDUE").length;
    const overduePenalty = Math.min(24, overdueFollowUps * 8);
    const pipelineHealthScore = Math.max(
      18,
      Math.min(98, Math.round(48 + connectedCallRate * 0.35 + conversionRate * 0.45 - overduePenalty)),
    );

    return {
      totalLeads: leads.length,
      totalCustomers: customers.length,
      newLeadsToday: leads.filter((l) => l.stageId === "stg-lead-new").length,
      pendingTasks: tasks.filter((t) => t.status !== "COMPLETED").length,
      overdueFollowUps,
      callsToday: calls.length,
      connectedCallRate,
      conversionRate,
      pipelineHealthScore,
      pipelineValueInr,
      stageDistribution: stages.map((stage) => ({
        stageId: stage.id,
        stageName: stage.name,
        count: leads.filter((l) => l.stageId === stage.id).length,
        tone: stage.colorTone,
      })),
      executiveStats: execs.map((exec) => ({
        executiveId: exec.id,
        executiveName: exec.name,
        assignedLeads: leads.filter((l) => l.assignedToId === exec.id).length,
        convertedCustomers: customers.filter((c) => c.assignedToId === exec.id).length,
        callsMade: calls.filter((c) => c.executiveId === exec.id).length,
        tasksCompleted: tasks.filter((t) => t.assignedToId === exec.id && t.status === "COMPLETED").length,
        overdueFollowUps: followUps.filter((f) => f.assignedToId === exec.id && f.status === "OVERDUE").length,
      })),
      weeklyCallTrend: DEFAULT_WEEKLY_CALL_TREND,
      callTrendsByPeriod: DEFAULT_CALL_TRENDS,
    };
  },
};
