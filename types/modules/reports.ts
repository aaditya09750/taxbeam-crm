export type CallTrendPeriod = "24h" | "7d" | "30d";

export interface CallTrendPoint {
  label: string;
  calls: number;
  connected: number;
}

export interface StageDistributionItem {
  stageId: string;
  stageName: string;
  count: number;
  tone: string;
  valueInr?: number;
}

export interface ExecutiveActivityStat {
  executiveId: string;
  executiveName: string;
  assignedLeads: number;
  convertedCustomers: number;
  callsMade: number;
  tasksCompleted: number;
  overdueFollowUps: number;
  weeklyPulse?: number[];
}

export type CallProviderTrendKey = "ALL" | "ZOOM_PHONE" | "RINGCENTRAL";

export interface DashboardOverviewData {
  totalLeads: number;
  totalCustomers: number;
  newLeadsToday: number;
  pendingTasks: number;
  overdueFollowUps: number;
  callsToday: number;
  totalCalls: number;
  connectedCallRate: number;
  conversionRate: number;
  pipelineHealthScore: number;
  pipelineValueInr: number;
  stageDistribution: StageDistributionItem[];
  executiveStats: ExecutiveActivityStat[];
  weeklyCallTrend: { day: string; calls: number; connected: number }[];
  callTrendsByPeriod: Record<CallTrendPeriod, CallTrendPoint[]>;
  callTrendsByProvider?: Record<CallProviderTrendKey, Record<CallTrendPeriod, CallTrendPoint[]>>;
}
