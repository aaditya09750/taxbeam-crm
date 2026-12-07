export interface CustomerMilestone {
  id: string;
  label: string;
  completed: boolean;
  current: boolean;
  updatedAt: string | null;
}

export interface CustomerPortalStatusUpdate {
  id: string;
  title: string;
  message: string;
  stageLabel: string;
  createdAt: string;
}

/**
 * Strictly sanitized Customer DTO — NEVER contains internal sales notes,
 * call recordings, executive tasks, or internal follow-up logs.
 */
export interface CustomerPortalOverview {
  customerCode: string;
  fullName: string;
  businessName: string;
  email: string;
  phone: string;
  serviceCategory: string;
  currentStageLabel: string;
  milestones: CustomerMilestone[];
  statusUpdates: CustomerPortalStatusUpdate[];
}
