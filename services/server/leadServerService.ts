import { calculateLeadScore } from "@/lib";
import {
  ApiError,
  assertLeadScopeAccess,
  assertValidObjectId,
  cleanOptionalString,
  isValidObjectId,
  parseTagsArray,
  prisma,
  sanitizeCsvCell,
  type AuthenticatedSession,
} from "@/lib/server";
import type { LeadFormValues } from "@/lib/validations";
import type { ActivityEntry, EntityType, Lead, LeadAttachment, StageChangeLog } from "@/types";
import {
  serializeActivity,
  serializeAttachment,
  serializeLead,
  serializeStageChangeLog,
} from "./serializers";

async function nextLeadCode(): Promise<string> {
  const count = await prisma.lead.count();
  return `TB-L-${101 + count + Math.floor(Math.random() * 50)}`;
}

async function resolveDefaultLeadStageId(): Promise<string> {
  const stage =
    (await prisma.pipelineStage.findFirst({ where: { scope: "LEAD", isDefault: true } })) ??
    (await prisma.pipelineStage.findFirst({ where: { scope: "LEAD" }, orderBy: { order: "asc" } }));
  if (!stage) {
    throw new ApiError(500, "STAGE_MISSING", "No lead pipeline stage configured. Run database seed.");
  }
  return stage.id;
}

export const leadServerService = {
  async list(session: AuthenticatedSession): Promise<Lead[]> {
    const where =
      session.role === "SUPER_ADMIN"
        ? { mergedIntoLeadId: null }
        : {
            mergedIntoLeadId: null,
            OR: [{ assignedToId: session.id }, { assignedToId: null }],
          };
    const rows = await prisma.lead.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
    return rows.map(serializeLead);
  },

  async getById(session: AuthenticatedSession, idRaw: string): Promise<Lead | null> {
    const id = assertValidObjectId(idRaw, "Lead");
    const row = await prisma.lead.findUnique({ where: { id } });
    if (!row) return null;
    assertLeadScopeAccess(session, row);
    return serializeLead(row);
  },

  async create(session: AuthenticatedSession, values: LeadFormValues): Promise<Lead> {
    const stageId = isValidObjectId(values.stageId)
      ? values.stageId
      : await resolveDefaultLeadStageId();

    const owner = isValidObjectId(values.assignedToId)
      ? await prisma.user.findUnique({
          where: { id: values.assignedToId },
          select: { id: true, name: true, role: true },
        })
      : null;

    const tags = parseTagsArray(values.tagsText);
    const createdTemp = {
      id: "draft",
      leadCode: "TB-L-NEW",
      fullName: values.fullName.trim(),
      businessName: values.businessName.trim(),
      email: values.email.trim().toLowerCase(),
      phone: values.phone.trim(),
      serviceCategory: values.serviceCategory.trim(),
      source: values.source.trim(),
      subSource: values.subSource?.trim(),
      priority: values.priority,
      temperature: values.temperature,
      tags,
      city: values.city?.trim(),
      state: values.state?.trim(),
      gstOrPanRef: values.gstOrPanRef?.trim(),
      expectedOnboardingDate: values.expectedOnboardingDate || null,
      stageId,
      assignedToId: owner?.id ?? null,
      assignedToName: owner?.name ?? null,
      estimatedValueInr: values.estimatedValueInr ?? 25000,
      notesSummary: values.notesSummary.trim(),
      lastCallAt: null,
      nextFollowUpAt: null,
      convertedCustomerId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const leadScore = calculateLeadScore(createdTemp);

    const row = await prisma.lead.create({
      data: {
        leadCode: await nextLeadCode(),
        fullName: createdTemp.fullName,
        businessName: createdTemp.businessName,
        email: createdTemp.email,
        phone: createdTemp.phone,
        categoryId: cleanOptionalString(values.categoryId),
        serviceId: cleanOptionalString(values.serviceId),
        serviceCategory: createdTemp.serviceCategory,
        source: createdTemp.source,
        subSource: cleanOptionalString(values.subSource),
        priority: values.priority,
        temperature: values.temperature,
        leadScore,
        tags,
        city: cleanOptionalString(values.city),
        state: cleanOptionalString(values.state),
        gstOrPanRef: cleanOptionalString(values.gstOrPanRef),
        expectedOnboardingDate: values.expectedOnboardingDate
          ? new Date(values.expectedOnboardingDate)
          : null,
        stageId,
        assignedToId: owner?.id ?? null,
        assignedToName: owner?.name ?? null,
        estimatedValueInr: Math.max(0, Math.round(values.estimatedValueInr ?? 25000)),
        notesSummary: createdTemp.notesSummary,
      },
    });

    await prisma.activityEntry.create({
      data: {
        entityType: "LEAD",
        entityId: row.id,
        kind: "NOTE",
        title: "Lead Created",
        description: `Created ${row.fullName} (${row.businessName}) via ${row.source}.`,
        actorName: session.name,
      },
    });

    if (owner && owner.id !== session.id) {
      await prisma.notification.create({
        data: {
          recipientRole: owner.role,
          recipientUserId: owner.id,
          category: "LEAD_ASSIGNED",
          title: "New Lead Assigned",
          message: `${row.fullName} (${row.businessName}) assigned to your pipeline.`,
          entityType: "LEAD",
          entityId: row.id,
        },
      });
    }

    return serializeLead(row);
  },

  async update(
    session: AuthenticatedSession,
    idRaw: string,
    values: Partial<LeadFormValues>,
  ): Promise<Lead> {
    const id = assertValidObjectId(idRaw, "Lead");
    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "NOT_FOUND", "Lead record not found.");
    assertLeadScopeAccess(session, existing);

    let nextOwnerId = existing.assignedToId;
    let nextOwnerName = existing.assignedToName;
    if (values.assignedToId !== undefined) {
      if (isValidObjectId(values.assignedToId)) {
        const owner = await prisma.user.findUnique({
          where: { id: values.assignedToId },
          select: { id: true, name: true },
        });
        nextOwnerId = owner?.id ?? null;
        nextOwnerName = owner?.name ?? null;
      } else {
        nextOwnerId = null;
        nextOwnerName = null;
      }
    }

    const nextStageId =
      values.stageId && isValidObjectId(values.stageId) ? values.stageId : existing.stageId;
    const stageChanged = nextStageId !== existing.stageId;

    const updated = await prisma.lead.update({
      where: { id },
      data: {
        ...(values.fullName !== undefined ? { fullName: values.fullName.trim() } : {}),
        ...(values.businessName !== undefined ? { businessName: values.businessName.trim() } : {}),
        ...(values.email !== undefined ? { email: values.email.trim().toLowerCase() } : {}),
        ...(values.phone !== undefined ? { phone: values.phone.trim() } : {}),
        ...(values.categoryId !== undefined ? { categoryId: cleanOptionalString(values.categoryId) } : {}),
        ...(values.serviceId !== undefined ? { serviceId: cleanOptionalString(values.serviceId) } : {}),
        ...(values.serviceCategory !== undefined ? { serviceCategory: values.serviceCategory.trim() } : {}),
        ...(values.source !== undefined ? { source: values.source.trim() } : {}),
        ...(values.subSource !== undefined ? { subSource: cleanOptionalString(values.subSource) } : {}),
        ...(values.priority !== undefined ? { priority: values.priority } : {}),
        ...(values.temperature !== undefined ? { temperature: values.temperature } : {}),
        ...(values.city !== undefined ? { city: cleanOptionalString(values.city) } : {}),
        ...(values.state !== undefined ? { state: cleanOptionalString(values.state) } : {}),
        ...(values.gstOrPanRef !== undefined ? { gstOrPanRef: cleanOptionalString(values.gstOrPanRef) } : {}),
        ...(values.expectedOnboardingDate !== undefined
          ? {
              expectedOnboardingDate: values.expectedOnboardingDate
                ? new Date(values.expectedOnboardingDate)
                : null,
            }
          : {}),
        ...(values.estimatedValueInr !== undefined
          ? { estimatedValueInr: Math.max(0, Math.round(values.estimatedValueInr)) }
          : {}),
        ...(values.notesSummary !== undefined ? { notesSummary: values.notesSummary.trim() } : {}),
        ...(values.tagsText !== undefined ? { tags: parseTagsArray(values.tagsText) } : {}),
        stageId: nextStageId,
        assignedToId: nextOwnerId,
        assignedToName: nextOwnerName,
      },
    });

    if (stageChanged) {
      const [fromStage, toStage] = await Promise.all([
        prisma.pipelineStage.findUnique({ where: { id: existing.stageId } }),
        prisma.pipelineStage.findUnique({ where: { id: nextStageId } }),
      ]);
      await Promise.all([
        prisma.stageChangeLog.create({
          data: {
            entityType: "LEAD",
            entityId: id,
            fromStageName: fromStage?.name ?? "Previous",
            toStageName: toStage?.name ?? "Updated",
            changedByName: session.name,
          },
        }),
        prisma.activityEntry.create({
          data: {
            entityType: "LEAD",
            entityId: id,
            kind: "STAGE_CHANGE",
            title: `Stage Changed to ${toStage?.name ?? "Updated"}`,
            description: `Moved from ${fromStage?.name ?? "Previous"} to ${toStage?.name ?? "Updated"}.`,
            actorName: session.name,
          },
        }),
      ]);
    }

    const dto = serializeLead(updated);
    const recalculated = calculateLeadScore(dto);
    if (recalculated !== dto.leadScore) {
      await prisma.lead.update({ where: { id }, data: { leadScore: recalculated } });
      dto.leadScore = recalculated;
    }

    return dto;
  },

  async bulkAssign(
    session: AuthenticatedSession,
    leadIdsRaw: string[],
    ownerIdRaw: string | null,
  ): Promise<void> {
    const validIds = leadIdsRaw.filter(isValidObjectId);
    if (validIds.length === 0) return;

    const owner = isValidObjectId(ownerIdRaw)
      ? await prisma.user.findUnique({
          where: { id: ownerIdRaw },
          select: { id: true, name: true, role: true },
        })
      : null;

    await prisma.lead.updateMany({
      where: { id: { in: validIds } },
      data: {
        assignedToId: owner?.id ?? null,
        assignedToName: owner?.name ?? null,
      },
    });

    if (owner && owner.id !== session.id) {
      await prisma.notification.create({
        data: {
          recipientRole: owner.role,
          recipientUserId: owner.id,
          category: "LEAD_ASSIGNED",
          title: `${validIds.length} Lead(s) Assigned`,
          message: `${session.name} assigned ${validIds.length} lead(s) to you.`,
        },
      });
    }
  },

  async bulkUpdateStage(
    session: AuthenticatedSession,
    leadIdsRaw: string[],
    stageIdRaw: string,
  ): Promise<void> {
    const toStageId = assertValidObjectId(stageIdRaw, "Stage");
    const validIds = leadIdsRaw.filter(isValidObjectId);
    if (validIds.length === 0) return;

    const toStage = await prisma.pipelineStage.findUnique({ where: { id: toStageId } });
    if (!toStage) throw new ApiError(404, "NOT_FOUND", "Target pipeline stage not found.");

    const affected = await prisma.lead.findMany({ where: { id: { in: validIds } } });
    for (const lead of affected) {
      assertLeadScopeAccess(session, lead);
      if (lead.stageId !== toStageId) {
        await this.update(session, lead.id, { stageId: toStageId });
      }
    }
  },

  async deleteMany(session: AuthenticatedSession, leadIdsRaw: string[]): Promise<void> {
    if (session.role !== "SUPER_ADMIN") {
      throw new ApiError(403, "FORBIDDEN", "Only Super Administrators can delete leads.");
    }
    const validIds = leadIdsRaw.filter(isValidObjectId);
    if (validIds.length === 0) return;
    await prisma.lead.deleteMany({ where: { id: { in: validIds } } });
  },

  async importRows(session: AuthenticatedSession, rows: LeadFormValues[]): Promise<number> {
    const fallbackStageId = await resolveDefaultLeadStageId();
    let importedCount = 0;

    for (const row of rows.slice(0, 200)) {
      await this.create(session, {
        ...row,
        fullName: sanitizeCsvCell(row.fullName),
        businessName: sanitizeCsvCell(row.businessName),
        notesSummary: sanitizeCsvCell(row.notesSummary),
        stageId: isValidObjectId(row.stageId) ? row.stageId : fallbackStageId,
      });
      importedCount += 1;
    }

    return importedCount;
  },

  async listActivities(entityType: EntityType, entityIdRaw: string): Promise<ActivityEntry[]> {
    const entityId = assertValidObjectId(entityIdRaw, entityType);
    const rows = await prisma.activityEntry.findMany({
      where: { entityType, entityId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(serializeActivity);
  },

  async appendActivity(input: Omit<ActivityEntry, "id" | "createdAt">): Promise<ActivityEntry> {
    const entityId = assertValidObjectId(input.entityId, input.entityType);
    const row = await prisma.activityEntry.create({
      data: {
        entityType: input.entityType,
        entityId,
        kind: input.kind,
        title: input.title,
        description: input.description,
        actorName: input.actorName,
      },
    });
    return serializeActivity(row);
  },

  async listStageHistory(entityIdRaw: string): Promise<StageChangeLog[]> {
    const entityId = assertValidObjectId(entityIdRaw, "Lead");
    const rows = await prisma.stageChangeLog.findMany({
      where: { entityId },
      orderBy: { changedAt: "desc" },
    });
    return rows.map(serializeStageChangeLog);
  },

  async listAttachments(leadIdRaw: string): Promise<LeadAttachment[]> {
    const leadId = assertValidObjectId(leadIdRaw, "Lead");
    const rows = await prisma.leadAttachment.findMany({
      where: { leadId },
      orderBy: { uploadedAt: "desc" },
    });
    return rows.map(serializeAttachment);
  },

  async addAttachment(
    session: AuthenticatedSession,
    leadIdRaw: string,
    input: { name: string; category: LeadAttachment["category"]; sizeLabel: string },
  ): Promise<LeadAttachment> {
    const leadId = assertValidObjectId(leadIdRaw, "Lead");
    const lead = await prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) throw new ApiError(404, "NOT_FOUND", "Lead not found.");
    assertLeadScopeAccess(session, lead);

    const row = await prisma.leadAttachment.create({
      data: {
        leadId,
        name: input.name.trim(),
        category: input.category,
        sizeLabel: input.sizeLabel.trim(),
        uploadedByName: session.name,
      },
    });

    await prisma.activityEntry.create({
      data: {
        entityType: "LEAD",
        entityId: leadId,
        kind: "NOTE",
        title: `Document Attached: ${row.name}`,
        description: `${row.category} (${row.sizeLabel}) logged cleanly.`,
        actorName: session.name,
      },
    });

    return serializeAttachment(row);
  },
};
