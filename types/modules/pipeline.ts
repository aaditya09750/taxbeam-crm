export interface PipelineStage {
  id: string;
  scope: "LEAD" | "CUSTOMER";
  name: string;
  slug: string;
  order: number;
  colorTone: "lime" | "forest" | "positive" | "warning" | "danger" | "neutral";
  isDefault: boolean;
  isTerminalWon?: boolean;
  isTerminalLost?: boolean;
  notifyOnEntry: boolean;
}

export interface StageChangeLog {
  id: string;
  entityType: "LEAD" | "CUSTOMER";
  entityId: string;
  fromStageName: string;
  toStageName: string;
  changedByName: string;
  changedAt: string;
  remark?: string;
}
