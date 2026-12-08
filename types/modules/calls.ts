import type { EntityType } from "../core/common";

export type CallingProvider = "ZOOM_PHONE" | "RINGCENTRAL";

export type CallStatus = "INITIATED" | "RINGING" | "CONNECTED" | "COMPLETED" | "MISSED" | "FAILED";

export type CallOutcome =
  "INTERESTED" | "CALLBACK_REQUESTED" | "DOCUMENTS_PENDING" | "NO_ANSWER" | "NOT_INTERESTED" | "RESOLVED";

export interface CallLog {
  id: string;
  provider: CallingProvider;
  entityType: EntityType;
  entityId: string;
  entityName: string;
  phoneNumber: string;
  executiveId: string;
  executiveName: string;
  status: CallStatus;
  outcome: CallOutcome;
  durationSeconds: number;
  notes: string;
  recordingUrl: string | null;
  isOrphan?: boolean;
  startedAt: string;
}

export interface CallingConnection {
  id: string;
  provider: CallingProvider;
  label: string;
  connected: boolean;
  accountEmail: string | null;
  extensionNumber: string | null;
  syncedCallsCount: number;
  lastSyncedAt: string | null;
}
