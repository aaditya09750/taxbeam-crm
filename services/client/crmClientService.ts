import { DEFAULT_BRAND_SETTINGS, DEFAULT_PIPELINE_STAGES } from "@/constants";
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
    const weeklyCallTrend = [
      { day: "Mon", calls: 14, connected: 10 },
      { day: "Tue", calls: 19, connected: 14 },
      { day: "Wed", calls: 17, connected: 12 },
      { day: "Thu", calls: 24, connected: 18 },
      { day: "Fri", calls: 21, connected: 16 },
      { day: "Sat", calls: 11, connected: 8 },
    ];

    return {
      totalLeads: leads.length,
      totalCustomers: customers.length,
      newLeadsToday: leads.filter((l) => l.stageId === "stg-lead-new").length,
      pendingTasks: tasks.filter((t) => t.status !== "COMPLETED").length,
      overdueFollowUps: followUps.filter((f) => f.status === "OVERDUE").length,
      callsToday: calls.length,
      connectedCallRate: calls.length
        ? Math.round((calls.filter((c) => c.status === "COMPLETED").length / calls.length) * 100)
        : 0,
      conversionRate,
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
};
