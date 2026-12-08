import { MOCK_ACTIVITIES, MOCK_CALL_LOGS, MOCK_LEADS, MOCK_MANAGED_USERS } from "@/data";
import {
  TB_STORAGE_KEYS,
  apiRequest,
  calculateLeadScore,
  isApiDataMode,
  readStorageJson,
  writeStorageJson,
} from "@/lib";
import type { ActivityEntry, CallLog, CallOutcome, Lead, ManagedUser } from "@/types";

export const callService = {
  async list(): Promise<CallLog[]> {
    if (isApiDataMode) {
      return apiRequest<CallLog[]>("/api/calls");
    }
    return readStorageJson<CallLog[]>(TB_STORAGE_KEYS.CALL_LOGS, MOCK_CALL_LOGS);
  },

  async create(entry: Omit<CallLog, "id" | "startedAt">): Promise<CallLog> {
    if (isApiDataMode) {
      return apiRequest<CallLog>("/api/calls", {
        method: "POST",
        body: JSON.stringify(entry),
      });
    }
    const all = await this.list();
    const created: CallLog = {
      ...entry,
      id: `call-${Date.now()}`,
      startedAt: new Date().toISOString(),
    };
    writeStorageJson(TB_STORAGE_KEYS.CALL_LOGS, [created, ...all]);
    return created;
  },

  async updateNotes(callId: string, patch: { outcome: CallOutcome; notes: string }): Promise<CallLog | null> {
    if (isApiDataMode) {
      return apiRequest<CallLog>(`/api/calls/${callId}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
    }
    const all = await this.list();
    let updated: CallLog | null = null;
    writeStorageJson(
      TB_STORAGE_KEYS.CALL_LOGS,
      all.map((item) => {
        if (item.id !== callId) return item;
        updated = { ...item, outcome: patch.outcome, notes: patch.notes };
        return updated;
      }),
    );
    return updated;
  },

  async convertOrphanToLead(
    callId: string,
    input: {
      fullName: string;
      businessName: string;
      email: string;
      serviceCategory: string;
      assignedToId: string | null;
    },
    actorName = "Super Admin",
  ): Promise<Lead> {
    if (isApiDataMode) {
      return apiRequest<Lead>(`/api/calls/${callId}/convert-orphan`, {
        method: "POST",
        body: JSON.stringify(input),
      });
    }
    const calls = await this.list();
    const call = calls.find((c) => c.id === callId);
    if (!call) throw new Error("Call record not found");

    const leads = readStorageJson<Lead[]>(TB_STORAGE_KEYS.LEADS, MOCK_LEADS);
    const users = readStorageJson<ManagedUser[]>(TB_STORAGE_KEYS.USERS, MOCK_MANAGED_USERS);
    const owner = input.assignedToId ? (users.find((u) => u.id === input.assignedToId) ?? null) : null;
    const now = new Date().toISOString();

    const newLead: Lead = {
      id: `lead-${Date.now()}`,
      leadCode: `TB-L-${100 + leads.length + 1}`,
      fullName: input.fullName,
      businessName: input.businessName,
      email: input.email,
      phone: call.phoneNumber,
      serviceCategory: input.serviceCategory,
      source: "COLD_CALL",
      priority: "HIGH",
      temperature: "WARM",
      tags: ["From Inbound Call"],
      stageId: "stg-lead-contacted",
      assignedToId: owner?.id ?? null,
      assignedToName: owner?.name ?? null,
      estimatedValueInr: 35000,
      notesSummary: call.notes || "Converted from inbound helpline call log.",
      lastCallAt: call.startedAt,
      nextFollowUpAt: null,
      convertedCustomerId: null,
      createdAt: now,
      updatedAt: now,
    };
    newLead.leadScore = calculateLeadScore(newLead);

    writeStorageJson(TB_STORAGE_KEYS.LEADS, [newLead, ...leads]);
    writeStorageJson(
      TB_STORAGE_KEYS.CALL_LOGS,
      calls.map((c) =>
        c.id === callId
          ? {
              ...c,
              isOrphan: false,
              entityType: "LEAD",
              entityId: newLead.id,
              entityName: newLead.fullName,
            }
          : c,
      ),
    );

    const activities = readStorageJson<ActivityEntry[]>(TB_STORAGE_KEYS.ACTIVITIES, MOCK_ACTIVITIES);
    writeStorageJson(TB_STORAGE_KEYS.ACTIVITIES, [
      {
        id: `act-${Date.now()}`,
        entityType: "LEAD",
        entityId: newLead.id,
        kind: "CALL",
        title: "Lead Created from Inbound Call",
        description: `Linked ${call.phoneNumber} call history to ${newLead.fullName}.`,
        actorName,
        createdAt: now,
      },
      ...activities,
    ]);

    return newLead;
  },
};
