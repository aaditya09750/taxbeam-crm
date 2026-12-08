import type {
  CallLog as PrismaCallLog,
  CallingConnection as PrismaCallingConnection,
  Customer as PrismaCustomer,
  FollowUp as PrismaFollowUp,
  Lead as PrismaLead,
  LeadAttachment as PrismaLeadAttachment,
  LeadSource as PrismaLeadSource,
  LeadSubSource as PrismaLeadSubSource,
  Notification as PrismaNotification,
  PipelineStage as PrismaPipelineStage,
  SavedLeadView as PrismaSavedLeadView,
  ServiceCategory as PrismaServiceCategory,
  StageChangeLog as PrismaStageChangeLog,
  Task as PrismaTask,
  TaxService as PrismaTaxService,
  User as PrismaUser,
  ActivityEntry as PrismaActivityEntry,
} from "@prisma/client";
import type {
  ActivityEntry,
  ActivityKind,
  AppNotification,
  CallLog,
  CallOutcome,
  CallStatus,
  CallingConnection,
  CallingProvider,
  Customer,
  EntityType,
  FollowUpItem,
  FollowUpStatus,
  Lead,
  LeadAttachment,
  LeadSourceConfig,
  LeadSubSourceConfig,
  LeadTemperature,
  ManagedUser,
  ModuleKey,
  NotificationCategory,
  PipelineStage,
  PriorityLevel,
  SavedLeadView,
  ServiceCategoryConfig,
  StageChangeLog,
  TaskItem,
  TaskStatus,
  TaxServiceConfig,
  UserRole,
} from "@/types";

export function toInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function serializeUser(row: PrismaUser): ManagedUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role as UserRole,
    active: row.active,
    permissions: row.permissions as ModuleKey[],
    revokedReason: row.revokedReason,
    revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
    revokedByName: row.revokedByName,
    createdAt: row.createdAt.toISOString(),
  };
}

export function serializeCategory(row: PrismaServiceCategory): ServiceCategoryConfig {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description ?? undefined,
    order: row.order,
    active: row.active,
  };
}

export function serializeTaxService(row: PrismaTaxService): TaxServiceConfig {
  return {
    id: row.id,
    categoryId: row.categoryId,
    code: row.code,
    name: row.name,
    defaultFeeInr: row.defaultFeeInr,
    order: row.order,
    active: row.active,
  };
}

export function serializeLeadSource(row: PrismaLeadSource): LeadSourceConfig {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    colorHex: row.colorHex,
    active: row.active,
  };
}

export function serializeLeadSubSource(row: PrismaLeadSubSource): LeadSubSourceConfig {
  return {
    id: row.id,
    sourceCode: row.sourceCode,
    code: row.code,
    name: row.name,
    active: row.active,
  };
}

export function serializeStage(row: PrismaPipelineStage): PipelineStage {
  return {
    id: row.id,
    scope: row.scope as "LEAD" | "CUSTOMER",
    name: row.name,
    slug: row.slug,
    order: row.order,
    colorTone: row.colorTone as PipelineStage["colorTone"],
    isDefault: row.isDefault,
    isTerminalWon: row.isTerminalWon,
    isTerminalLost: row.isTerminalLost,
    notifyOnEntry: row.notifyOnEntry,
  };
}

export function serializeLead(row: PrismaLead): Lead {
  return {
    id: row.id,
    leadCode: row.leadCode,
    fullName: row.fullName,
    businessName: row.businessName,
    email: row.email,
    phone: row.phone,
    categoryId: row.categoryId ?? undefined,
    serviceId: row.serviceId ?? undefined,
    serviceCategory: row.serviceCategory,
    source: row.source,
    subSource: row.subSource ?? undefined,
    priority: row.priority as PriorityLevel,
    temperature: row.temperature as LeadTemperature,
    leadScore: row.leadScore,
    tags: row.tags,
    city: row.city ?? undefined,
    state: row.state ?? undefined,
    gstOrPanRef: row.gstOrPanRef ?? undefined,
    expectedOnboardingDate: row.expectedOnboardingDate ? row.expectedOnboardingDate.toISOString() : null,
    stageId: row.stageId,
    assignedToId: row.assignedToId,
    assignedToName: row.assignedToName,
    estimatedValueInr: row.estimatedValueInr,
    notesSummary: row.notesSummary,
    lastCallAt: row.lastCallAt ? row.lastCallAt.toISOString() : null,
    nextFollowUpAt: row.nextFollowUpAt ? row.nextFollowUpAt.toISOString() : null,
    convertedCustomerId: row.convertedCustomerId,
    mergedIntoLeadId: row.mergedIntoLeadId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function serializeCustomer(row: PrismaCustomer): Customer {
  return {
    id: row.id,
    customerCode: row.customerCode,
    fullName: row.fullName,
    businessName: row.businessName,
    email: row.email,
    phone: row.phone,
    gstOrPanRef: row.gstOrPanRef ?? undefined,
    serviceCategory: row.serviceCategory,
    customerStageId: row.customerStageId,
    assignedToId: row.assignedToId,
    assignedToName: row.assignedToName,
    sourceLeadId: row.sourceLeadId,
    portalEnabled: row.portalEnabled,
    internalNotesSummary: row.internalNotesSummary,
    convertedAt: row.convertedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function serializeCallLog(row: PrismaCallLog): CallLog {
  return {
    id: row.id,
    provider: row.provider as CallingProvider,
    entityType: row.entityType as EntityType,
    entityId: row.entityId ?? "",
    entityName: row.entityName,
    phoneNumber: row.phoneNumber,
    executiveId: row.executiveId,
    executiveName: row.executiveName,
    status: row.status as CallStatus,
    outcome: row.outcome as CallOutcome,
    durationSeconds: row.durationSeconds,
    notes: row.notes,
    recordingUrl: row.recordingUrl,
    isOrphan: row.isOrphan,
    startedAt: row.startedAt.toISOString(),
  };
}

export function serializeTask(row: PrismaTask): TaskItem {
  const now = Date.now();
  const computedStatus =
    (row.status === "PENDING" || row.status === "IN_PROGRESS") && row.dueDate.getTime() < now ? "OVERDUE" : row.status;

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority as PriorityLevel,
    status: computedStatus as TaskStatus,
    dueDate: row.dueDate.toISOString(),
    entityType: (row.entityType as EntityType) ?? null,
    entityId: row.entityId,
    entityName: row.entityName,
    assignedToId: row.assignedToId,
    assignedToName: row.assignedToName,
    createdByName: row.createdByName,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export function serializeFollowUp(row: PrismaFollowUp): FollowUpItem {
  const now = Date.now();
  const computedStatus = row.status === "UPCOMING" && row.scheduledAt.getTime() < now ? "OVERDUE" : row.status;

  return {
    id: row.id,
    entityType: row.entityType as EntityType,
    entityId: row.entityId,
    entityName: row.entityName,
    phoneNumber: row.phoneNumber,
    scheduledAt: row.scheduledAt.toISOString(),
    status: computedStatus as FollowUpStatus,
    remarks: row.remarks,
    outcomeNote: row.outcomeNote ?? undefined,
    assignedToId: row.assignedToId,
    assignedToName: row.assignedToName,
    channelHint: row.channelHint as FollowUpItem["channelHint"],
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export function serializeActivity(row: PrismaActivityEntry): ActivityEntry {
  return {
    id: row.id,
    entityType: row.entityType as EntityType,
    entityId: row.entityId,
    kind: row.kind as ActivityKind,
    title: row.title,
    description: row.description,
    actorName: row.actorName,
    createdAt: row.createdAt.toISOString(),
  };
}

export function serializeStageChangeLog(row: PrismaStageChangeLog): StageChangeLog {
  return {
    id: row.id,
    entityType: row.entityType as "LEAD" | "CUSTOMER",
    entityId: row.entityId,
    fromStageName: row.fromStageName,
    toStageName: row.toStageName,
    changedByName: row.changedByName,
    remark: row.remark ?? undefined,
    changedAt: row.changedAt.toISOString(),
  };
}

export function serializeAttachment(row: PrismaLeadAttachment): LeadAttachment {
  return {
    id: row.id,
    leadId: row.leadId,
    name: row.name,
    category: row.category as LeadAttachment["category"],
    sizeLabel: row.sizeLabel,
    uploadedByName: row.uploadedByName,
    uploadedAt: row.uploadedAt.toISOString(),
  };
}

export function serializeSavedView(row: PrismaSavedLeadView): SavedLeadView {
  return {
    id: row.id,
    name: row.name,
    quickFilter: row.quickFilter,
    stageFilter: row.stageFilter,
    sourceFilter: row.sourceFilter,
    temperatureFilter: row.temperatureFilter,
  };
}

export function serializeNotification(row: PrismaNotification, viewerUserId?: string): AppNotification {
  const readByUserIds = Array.isArray(row.readByUserIds) ? row.readByUserIds : [];
  const isReadForViewer = Boolean(row.read) || Boolean(viewerUserId && readByUserIds.includes(viewerUserId));
  return {
    id: row.id,
    recipientRole: row.recipientRole as UserRole,
    recipientUserId: row.recipientUserId ?? "",
    category: row.category as NotificationCategory,
    title: row.title,
    message: row.message,
    read: isReadForViewer,
    entityType: (row.entityType as EntityType) ?? undefined,
    entityId: row.entityId ?? undefined,
    createdAt: row.createdAt.toISOString(),
  };
}

export function serializeCallingConnection(row: PrismaCallingConnection): CallingConnection {
  return {
    id: row.id,
    provider: row.provider as CallingProvider,
    label: row.label,
    connected: row.connected,
    accountEmail: row.accountEmail,
    extensionNumber: row.extensionNumber,
    syncedCallsCount: row.syncedCallsCount,
    lastSyncedAt: row.lastSyncedAt ? row.lastSyncedAt.toISOString() : null,
  };
}
