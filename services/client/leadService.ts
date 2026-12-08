import { DEFAULT_PIPELINE_STAGES } from "@/constants";
import {
  MOCK_ACTIVITIES,
  MOCK_LEAD_ATTACHMENTS,
  MOCK_LEAD_SOURCES,
  MOCK_LEAD_SUB_SOURCES,
  MOCK_LEADS,
  MOCK_MANAGED_USERS,
  MOCK_SAVED_VIEWS,
  MOCK_STAGE_HISTORY,
} from "@/data";
import {
  TB_STORAGE_KEYS,
  apiRequest,
  calculateLeadScore,
  isApiDataMode,
  readStorageJson,
  writeStorageJson,
} from "@/lib";
import type { LeadFormValues } from "@/lib/validations";
import type {
  ActivityEntry,
  Customer,
  EntityType,
  FollowUpItem,
  Lead,
  LeadAttachment,
  LeadConversionResult,
  LeadSourceConfig,
  LeadSubSourceConfig,
  ManagedUser,
  PipelineStage,
  SavedLeadView,
  StageChangeLog,
  TaskItem,
} from "@/types";

function parseTags(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

interface LeadDetailBundle {
  lead: Lead;
  activities: ActivityEntry[];
  stageHistory: StageChangeLog[];
  attachments: LeadAttachment[];
}

export const leadService = {
  async list(): Promise<Lead[]> {
    if (isApiDataMode) {
      return apiRequest<Lead[]>("/api/leads");
    }
    return readStorageJson<Lead[]>(TB_STORAGE_KEYS.LEADS, MOCK_LEADS);
  },

  async getById(id: string): Promise<Lead | null> {
    if (isApiDataMode) {
      const detail = await apiRequest<LeadDetailBundle>(`/api/leads/${id}`);
      return detail.lead;
    }
    const items = await this.list();
    return items.find((item) => item.id === id) ?? null;
  },

  async create(values: LeadFormValues, actorName = "Super Admin"): Promise<Lead> {
    if (isApiDataMode) {
      return apiRequest<Lead>("/api/leads", {
        method: "POST",
        body: JSON.stringify(values),
      });
    }
    const existing = await this.list();
    const users = readStorageJson<ManagedUser[]>(TB_STORAGE_KEYS.USERS, MOCK_MANAGED_USERS);
    const owner = users.find((u) => u.id === values.assignedToId) ?? null;
    const now = new Date().toISOString();
    const draft: Lead = {
      id: `lead-${Date.now()}`,
      leadCode: `TB-L-${100 + existing.length + 1}`,
      fullName: values.fullName,
      businessName: values.businessName,
      email: values.email,
      phone: values.phone,
      categoryId: values.categoryId || undefined,
      serviceId: values.serviceId || undefined,
      serviceCategory: values.serviceCategory,
      source: values.source,
      subSource: values.subSource || undefined,
      priority: values.priority,
      temperature: values.temperature,
      tags: parseTags(values.tagsText),
      city: values.city || undefined,
      state: values.state || undefined,
      gstOrPanRef: values.gstOrPanRef || undefined,
      expectedOnboardingDate: values.expectedOnboardingDate || null,
      stageId: values.stageId,
      assignedToId: owner?.id ?? null,
      assignedToName: owner?.name ?? null,
      estimatedValueInr: values.estimatedValueInr ?? 30000,
      notesSummary: values.notesSummary ?? "",
      lastCallAt: null,
      nextFollowUpAt: null,
      convertedCustomerId: null,
      createdAt: now,
      updatedAt: now,
    };
    draft.leadScore = calculateLeadScore(draft);
    writeStorageJson(TB_STORAGE_KEYS.LEADS, [draft, ...existing]);
    await this.appendActivity({
      entityType: "LEAD",
      entityId: draft.id,
      kind: "NOTE",
      title: "Lead Created",
      description: `Added ${draft.fullName} (${draft.businessName}) via ${draft.source}.`,
      actorName,
    });
    return draft;
  },

  async update(id: string, values: Partial<LeadFormValues>): Promise<Lead | null> {
    if (isApiDataMode) {
      return apiRequest<Lead>(`/api/leads/${id}`, {
        method: "PATCH",
        body: JSON.stringify(values),
      });
    }
    const existing = await this.list();
    const users = readStorageJson<ManagedUser[]>(TB_STORAGE_KEYS.USERS, MOCK_MANAGED_USERS);
    const now = new Date().toISOString();
    let updatedLead: Lead | null = null;

    const next = existing.map((item) => {
      if (item.id !== id) return item;
      const owner =
        values.assignedToId !== undefined ? (users.find((u) => u.id === values.assignedToId) ?? null) : undefined;
      const merged: Lead = {
        ...item,
        fullName: values.fullName ?? item.fullName,
        businessName: values.businessName ?? item.businessName,
        email: values.email ?? item.email,
        phone: values.phone ?? item.phone,
        categoryId: values.categoryId !== undefined ? values.categoryId : item.categoryId,
        serviceId: values.serviceId !== undefined ? values.serviceId : item.serviceId,
        serviceCategory: values.serviceCategory ?? item.serviceCategory,
        source: values.source ?? item.source,
        subSource: values.subSource ?? item.subSource,
        priority: values.priority ?? item.priority,
        temperature: values.temperature ?? item.temperature,
        city: values.city ?? item.city,
        state: values.state ?? item.state,
        gstOrPanRef: values.gstOrPanRef ?? item.gstOrPanRef,
        expectedOnboardingDate:
          values.expectedOnboardingDate !== undefined
            ? values.expectedOnboardingDate || null
            : item.expectedOnboardingDate,
        stageId: values.stageId ?? item.stageId,
        estimatedValueInr: values.estimatedValueInr ?? item.estimatedValueInr,
        notesSummary: values.notesSummary ?? item.notesSummary,
        tags: values.tagsText !== undefined ? parseTags(values.tagsText) : item.tags,
        assignedToId: owner !== undefined ? (owner?.id ?? null) : item.assignedToId,
        assignedToName: owner !== undefined ? (owner?.name ?? null) : item.assignedToName,
        updatedAt: now,
      };
      merged.leadScore = calculateLeadScore(merged);
      updatedLead = merged;
      return merged;
    });

    writeStorageJson(TB_STORAGE_KEYS.LEADS, next);
    return updatedLead;
  },

  async bulkAssign(leadIds: string[], ownerId: string | null): Promise<void> {
    if (isApiDataMode) {
      await apiRequest("/api/leads/bulk-assign", {
        method: "POST",
        body: JSON.stringify({ leadIds, ownerId }),
      });
      return;
    }
    const existing = await this.list();
    const users = readStorageJson<ManagedUser[]>(TB_STORAGE_KEYS.USERS, MOCK_MANAGED_USERS);
    const owner = ownerId ? (users.find((u) => u.id === ownerId) ?? null) : null;
    const now = new Date().toISOString();
    const idSet = new Set(leadIds);

    writeStorageJson(
      TB_STORAGE_KEYS.LEADS,
      existing.map((lead) =>
        idSet.has(lead.id)
          ? {
              ...lead,
              assignedToId: owner?.id ?? null,
              assignedToName: owner?.name ?? null,
              updatedAt: now,
            }
          : lead,
      ),
    );
  },

  async bulkUpdateStage(leadIds: string[], toStageId: string, actorName = "Super Admin"): Promise<void> {
    if (isApiDataMode) {
      await apiRequest("/api/leads/bulk-stage", {
        method: "POST",
        body: JSON.stringify({ leadIds, stageId: toStageId }),
      });
      return;
    }
    const existing = await this.list();
    const stages = readStorageJson<PipelineStage[]>(TB_STORAGE_KEYS.STAGES, DEFAULT_PIPELINE_STAGES);
    const toStage = stages.find((s) => s.id === toStageId);
    const now = new Date().toISOString();
    const idSet = new Set(leadIds);
    const stageHistory = readStorageJson<StageChangeLog[]>(TB_STORAGE_KEYS.STAGE_HISTORY, MOCK_STAGE_HISTORY);
    const appendedHistory: StageChangeLog[] = [];

    const next = existing.map((lead) => {
      if (!idSet.has(lead.id) || lead.stageId === toStageId) return lead;
      const fromStage = stages.find((s) => s.id === lead.stageId);
      appendedHistory.push({
        id: `stgh-${Date.now()}-${lead.id}`,
        entityType: "LEAD",
        entityId: lead.id,
        fromStageName: fromStage?.name ?? "Previous Stage",
        toStageName: toStage?.name ?? "Updated Stage",
        changedByName: actorName,
        changedAt: now,
      });
      const updated = { ...lead, stageId: toStageId, updatedAt: now };
      updated.leadScore = calculateLeadScore(updated);
      return updated;
    });

    writeStorageJson(TB_STORAGE_KEYS.LEADS, next);
    if (appendedHistory.length > 0) {
      writeStorageJson(TB_STORAGE_KEYS.STAGE_HISTORY, [...appendedHistory, ...stageHistory]);
    }
  },

  async deleteMany(leadIds: string[]): Promise<void> {
    if (isApiDataMode) {
      await apiRequest("/api/leads/bulk-delete", {
        method: "POST",
        body: JSON.stringify({ leadIds }),
      });
      return;
    }
    const existing = await this.list();
    const idSet = new Set(leadIds);
    writeStorageJson(
      TB_STORAGE_KEYS.LEADS,
      existing.filter((item) => !idSet.has(item.id)),
    );
  },

  async importRows(rows: LeadFormValues[], actorName = "Super Admin"): Promise<number> {
    if (isApiDataMode) {
      const res = await apiRequest<{ importedCount: number }>("/api/leads/import", {
        method: "POST",
        body: JSON.stringify({ rows }),
      });
      return res.importedCount;
    }
    for (const row of rows) {
      await this.create(row, actorName);
    }
    return rows.length;
  },

  async convertToCustomer(
    leadId: string,
    input: { gstOrPanRef?: string; customerStageId: string; portalEnabled: boolean; temporaryPassword?: string },
    actorName = "Super Admin",
  ): Promise<LeadConversionResult> {
    if (isApiDataMode) {
      return apiRequest<LeadConversionResult>(`/api/leads/${leadId}/convert`, {
        method: "POST",
        body: JSON.stringify(input),
      });
    }
    const leads = await this.list();
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) throw new Error("Lead record not found");

    const customers = readStorageJson<Customer[]>(TB_STORAGE_KEYS.CUSTOMERS, []);
    const stages = readStorageJson<PipelineStage[]>(TB_STORAGE_KEYS.STAGES, DEFAULT_PIPELINE_STAGES);
    const wonStageId = stages.find((s) => s.scope === "LEAD" && s.isTerminalWon)?.id ?? "stg-lead-converted";
    const now = new Date().toISOString();
    const customerId = `cust-${Date.now()}`;
    const customerCode = `TB-C-${String(41 + customers.length + 1).padStart(3, "0")}`;

    const newCustomer: Customer = {
      id: customerId,
      customerCode,
      fullName: lead.fullName,
      businessName: lead.businessName,
      email: lead.email,
      phone: lead.phone,
      gstOrPanRef: input.gstOrPanRef || lead.gstOrPanRef,
      serviceCategory: lead.serviceCategory,
      customerStageId: input.customerStageId,
      assignedToId: lead.assignedToId,
      assignedToName: lead.assignedToName,
      sourceLeadId: lead.id,
      portalEnabled: input.portalEnabled,
      internalNotesSummary: lead.notesSummary,
      convertedAt: now,
      updatedAt: now,
    };

    writeStorageJson(TB_STORAGE_KEYS.CUSTOMERS, [newCustomer, ...customers]);
    writeStorageJson(
      TB_STORAGE_KEYS.LEADS,
      leads.map((l) =>
        l.id === leadId
          ? {
              ...l,
              stageId: wonStageId,
              convertedCustomerId: customerId,
              leadScore: calculateLeadScore({ ...l, stageId: wonStageId }),
              updatedAt: now,
            }
          : l,
      ),
    );

    const tasks = readStorageJson<TaskItem[]>(TB_STORAGE_KEYS.TASKS, []);
    writeStorageJson(
      TB_STORAGE_KEYS.TASKS,
      tasks.map((t) =>
        t.entityType === "LEAD" && t.entityId === leadId ? { ...t, entityType: "CUSTOMER", entityId: customerId } : t,
      ),
    );

    const followUps = readStorageJson<FollowUpItem[]>(TB_STORAGE_KEYS.FOLLOW_UPS, []);
    writeStorageJson(
      TB_STORAGE_KEYS.FOLLOW_UPS,
      followUps.map((f) =>
        f.entityType === "LEAD" && f.entityId === leadId ? { ...f, entityType: "CUSTOMER", entityId: customerId } : f,
      ),
    );

    await this.appendActivity({
      entityType: "LEAD",
      entityId: leadId,
      kind: "CONVERSION",
      title: `Converted to Customer (${customerCode})`,
      description: `Portal access: ${input.portalEnabled ? "Enabled" : "Disabled"}. Tasks & follow-ups migrated cleanly.`,
      actorName,
    });

    return {
      customerId,
      customerCode,
      portalEmail: lead.email,
      temporaryPassword: input.temporaryPassword || "TaxBeam@2026",
    };
  },

  async listSources(): Promise<LeadSourceConfig[]> {
    if (isApiDataMode) {
      return apiRequest<LeadSourceConfig[]>("/api/leads/sources");
    }
    return readStorageJson<LeadSourceConfig[]>(TB_STORAGE_KEYS.LEAD_SOURCES, MOCK_LEAD_SOURCES);
  },

  async listSubSources(): Promise<LeadSubSourceConfig[]> {
    if (isApiDataMode) {
      return apiRequest<LeadSubSourceConfig[]>("/api/leads/sub-sources");
    }
    return readStorageJson<LeadSubSourceConfig[]>(TB_STORAGE_KEYS.LEAD_SUB_SOURCES, MOCK_LEAD_SUB_SOURCES);
  },

  async createSource(input: { name: string; code: string; colorHex: string }): Promise<LeadSourceConfig> {
    if (isApiDataMode) {
      return apiRequest<LeadSourceConfig>("/api/leads/sources", {
        method: "POST",
        body: JSON.stringify(input),
      });
    }
    const existing = await this.listSources();
    const next: LeadSourceConfig = {
      id: `src-${Date.now()}`,
      name: input.name,
      code: input.code.toUpperCase().replace(/[^A-Z0-9_]+/g, "_"),
      colorHex: input.colorHex,
      active: true,
    };
    writeStorageJson(TB_STORAGE_KEYS.LEAD_SOURCES, [...existing, next]);
    return next;
  },

  async toggleSource(id: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/leads/sources/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ toggle: true }),
      });
      return;
    }
    const existing = await this.listSources();
    writeStorageJson(
      TB_STORAGE_KEYS.LEAD_SOURCES,
      existing.map((src) => (src.id === id ? { ...src, active: !src.active } : src)),
    );
  },

  async updateSource(
    id: string,
    patch: Partial<Pick<LeadSourceConfig, "name" | "code" | "colorHex" | "active">>,
  ): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/leads/sources/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      return;
    }
    const existing = await this.listSources();
    writeStorageJson(
      TB_STORAGE_KEYS.LEAD_SOURCES,
      existing.map((src) =>
        src.id === id
          ? {
              ...src,
              ...patch,
              code: patch.code ? patch.code.toUpperCase().replace(/[^A-Z0-9_]+/g, "_") : src.code,
            }
          : src,
      ),
    );
  },

  async deleteSource(id: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/leads/sources/${id}`, { method: "DELETE" });
      return;
    }
    const existing = await this.listSources();
    const target = existing.find((s) => s.id === id);
    writeStorageJson(
      TB_STORAGE_KEYS.LEAD_SOURCES,
      existing.filter((s) => s.id !== id),
    );
    if (target) {
      const subs = await this.listSubSources();
      writeStorageJson(
        TB_STORAGE_KEYS.LEAD_SUB_SOURCES,
        subs.filter((sub) => sub.sourceCode !== target.code),
      );
    }
  },

  async createSubSource(input: { sourceCode: string; name: string; code: string }): Promise<LeadSubSourceConfig> {
    if (isApiDataMode) {
      return apiRequest<LeadSubSourceConfig>("/api/leads/sub-sources", {
        method: "POST",
        body: JSON.stringify(input),
      });
    }
    const existing = await this.listSubSources();
    const next: LeadSubSourceConfig = {
      id: `sub-${Date.now()}`,
      sourceCode: input.sourceCode.toUpperCase(),
      code: input.code.toUpperCase().replace(/[^A-Z0-9_]+/g, "_"),
      name: input.name.trim(),
      active: true,
    };
    writeStorageJson(TB_STORAGE_KEYS.LEAD_SUB_SOURCES, [...existing, next]);
    return next;
  },

  async toggleSubSource(id: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/leads/sub-sources/${id}`, { method: "PATCH" });
      return;
    }
    const existing = await this.listSubSources();
    writeStorageJson(
      TB_STORAGE_KEYS.LEAD_SUB_SOURCES,
      existing.map((sub) => (sub.id === id ? { ...sub, active: !sub.active } : sub)),
    );
  },

  async deleteSubSource(id: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/leads/sub-sources/${id}`, { method: "DELETE" });
      return;
    }
    const existing = await this.listSubSources();
    writeStorageJson(
      TB_STORAGE_KEYS.LEAD_SUB_SOURCES,
      existing.filter((sub) => sub.id !== id),
    );
  },

  async listSavedViews(): Promise<SavedLeadView[]> {
    if (isApiDataMode) {
      return apiRequest<SavedLeadView[]>("/api/leads/views");
    }
    return readStorageJson<SavedLeadView[]>(TB_STORAGE_KEYS.SAVED_VIEWS, MOCK_SAVED_VIEWS);
  },

  async saveView(view: Omit<SavedLeadView, "id">): Promise<SavedLeadView> {
    if (isApiDataMode) {
      return apiRequest<SavedLeadView>("/api/leads/views", {
        method: "POST",
        body: JSON.stringify(view),
      });
    }
    const existing = await this.listSavedViews();
    const created: SavedLeadView = { ...view, id: `view-${Date.now()}` };
    writeStorageJson(TB_STORAGE_KEYS.SAVED_VIEWS, [...existing, created]);
    return created;
  },

  async listActivities(entityType: EntityType, entityId: string): Promise<ActivityEntry[]> {
    if (isApiDataMode) {
      return apiRequest<ActivityEntry[]>(
        `/api/activities?entityType=${encodeURIComponent(entityType)}&entityId=${encodeURIComponent(entityId)}`,
      );
    }
    const all = readStorageJson<ActivityEntry[]>(TB_STORAGE_KEYS.ACTIVITIES, MOCK_ACTIVITIES);
    return all.filter((item) => item.entityType === entityType && item.entityId === entityId);
  },

  async listStageHistory(entityId: string): Promise<StageChangeLog[]> {
    if (isApiDataMode) {
      const detail = await apiRequest<LeadDetailBundle>(`/api/leads/${entityId}`);
      return detail.stageHistory;
    }
    const all = readStorageJson<StageChangeLog[]>(TB_STORAGE_KEYS.STAGE_HISTORY, MOCK_STAGE_HISTORY);
    return all.filter((item) => item.entityId === entityId);
  },

  async listAttachments(leadId: string): Promise<LeadAttachment[]> {
    if (isApiDataMode) {
      return apiRequest<LeadAttachment[]>(`/api/leads/${leadId}/attachments`);
    }
    const all = readStorageJson<LeadAttachment[]>(TB_STORAGE_KEYS.LEAD_ATTACHMENTS, MOCK_LEAD_ATTACHMENTS);
    return all.filter((item) => item.leadId === leadId);
  },

  async addAttachment(att: Omit<LeadAttachment, "id" | "uploadedAt">): Promise<LeadAttachment> {
    if (isApiDataMode) {
      return apiRequest<LeadAttachment>(`/api/leads/${att.leadId}/attachments`, {
        method: "POST",
        body: JSON.stringify({
          name: att.name,
          category: att.category,
          sizeLabel: att.sizeLabel,
        }),
      });
    }
    const all = readStorageJson<LeadAttachment[]>(TB_STORAGE_KEYS.LEAD_ATTACHMENTS, MOCK_LEAD_ATTACHMENTS);
    const next: LeadAttachment = { ...att, id: `att-${Date.now()}`, uploadedAt: new Date().toISOString() };
    writeStorageJson(TB_STORAGE_KEYS.LEAD_ATTACHMENTS, [next, ...all]);
    return next;
  },

  async appendActivity(entry: Omit<ActivityEntry, "id" | "createdAt">): Promise<ActivityEntry> {
    if (isApiDataMode) {
      return apiRequest<ActivityEntry>("/api/activities", {
        method: "POST",
        body: JSON.stringify({
          entityType: entry.entityType,
          entityId: entry.entityId,
          kind: entry.kind,
          title: entry.title,
          description: entry.description,
        }),
      });
    }
    const all = readStorageJson<ActivityEntry[]>(TB_STORAGE_KEYS.ACTIVITIES, MOCK_ACTIVITIES);
    const next: ActivityEntry = { ...entry, id: `act-${Date.now()}`, createdAt: new Date().toISOString() };
    writeStorageJson(TB_STORAGE_KEYS.ACTIVITIES, [next, ...all]);
    return next;
  },
};
