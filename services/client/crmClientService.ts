import { DEFAULT_CALL_TRENDS, DEFAULT_PIPELINE_STAGES, DEFAULT_WEEKLY_CALL_TREND } from "@/constants";
import {
  MOCK_CALLING_CONNECTIONS,
  MOCK_CALL_LOGS,
  MOCK_CUSTOMERS,
  MOCK_FOLLOW_UPS,
  MOCK_LEADS,
  MOCK_MANAGED_USERS,
  MOCK_NOTIFICATIONS,
  MOCK_TASKS,
} from "@/data";
import { apiRequest, isApiDataMode } from "@/lib/apiClient";
import { TB_STORAGE_KEYS, readStorageJson } from "@/lib/mockStorage";
import type {
  AppNotification,
  CallLog,
  CallingConnection,
  Customer,
  DashboardOverviewData,
  FollowUpItem,
  Lead,
  ManagedUser,
  PipelineStage,
  TaskItem,
} from "@/types";
import { callService } from "./callService";
import { customerService } from "./customerService";
import { leadService } from "./leadService";
import { taskFollowUpService } from "./taskFollowUpService";
import { userSettingsService } from "./userSettingsService";

export const crmClientService = {
  getLeads: (): Promise<Lead[]> => leadService.list(),
  getCustomers: (): Promise<Customer[]> => customerService.list(),
  getStages: (): Promise<PipelineStage[]> => userSettingsService.listStages(),
  getCallLogs: (): Promise<CallLog[]> => callService.list(),
  getCallingConnections: (): Promise<CallingConnection[]> => userSettingsService.listCallingConnections(),
  getTasks: (): Promise<TaskItem[]> => taskFollowUpService.listTasks(),
  getFollowUps: (): Promise<FollowUpItem[]> => taskFollowUpService.listFollowUps(),
  getNotifications: (): Promise<AppNotification[]> => userSettingsService.listNotifications(),
  getUsers: (): Promise<ManagedUser[]> => userSettingsService.listUsers(),

  async getDashboardSummary(): Promise<DashboardOverviewData> {
    if (isApiDataMode) {
      return apiRequest<DashboardOverviewData>("/api/reports/dashboard");
    }

    const leads = readStorageJson<Lead[]>(TB_STORAGE_KEYS.LEADS, MOCK_LEADS);
    const customers = readStorageJson<Customer[]>(TB_STORAGE_KEYS.CUSTOMERS, MOCK_CUSTOMERS);
    const stages = readStorageJson<PipelineStage[]>(TB_STORAGE_KEYS.STAGES, DEFAULT_PIPELINE_STAGES).filter(
      (s) => s.scope === "LEAD",
    );
    const tasks = readStorageJson<TaskItem[]>(TB_STORAGE_KEYS.TASKS, MOCK_TASKS);
    const followUps = readStorageJson<FollowUpItem[]>(TB_STORAGE_KEYS.FOLLOW_UPS, MOCK_FOLLOW_UPS);
    const calls = readStorageJson<CallLog[]>(TB_STORAGE_KEYS.CALL_LOGS, MOCK_CALL_LOGS);
    const execs = readStorageJson<ManagedUser[]>(TB_STORAGE_KEYS.USERS, MOCK_MANAGED_USERS).filter(
      (u) => u.role === "SALES_EXECUTIVE",
    );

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

    const newStage = stages.find((s) => s.isDefault) ?? stages[0];

    return {
      totalLeads: leads.length,
      totalCustomers: customers.length,
      newLeadsToday: leads.filter((l) => l.stageId === newStage?.id).length,
      pendingTasks: tasks.filter((t) => t.status !== "COMPLETED").length,
      overdueFollowUps,
      callsToday: calls.length,
      totalCalls: calls.length,
      connectedCallRate,
      conversionRate,
      pipelineHealthScore,
      pipelineValueInr,
      stageDistribution: stages.map((stage) => {
        const stageLeads = leads.filter((l) => l.stageId === stage.id);
        return {
          stageId: stage.id,
          stageName: stage.name,
          count: stageLeads.length,
          tone: stage.colorTone,
          valueInr: stageLeads.reduce((sum, l) => sum + (l.estimatedValueInr ?? 0), 0),
        };
      }),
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
