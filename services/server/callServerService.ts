import { calculateLeadScore } from "@/lib";
import {
  ApiError,
  assertValidObjectId,
  generateNextLeadCode,
  isUniqueConstraintCollision,
  isValidObjectId,
  prisma,
  type AuthenticatedSession,
} from "@/lib/server";
import type { CallLog, CallOutcome, CallingProvider, EntityType, Lead } from "@/types";
import { serializeCallLog, serializeLead } from "./serializers";

export const callServerService = {
  async list(session: AuthenticatedSession): Promise<CallLog[]> {
    const where =
      session.role === "SUPER_ADMIN"
        ? {}
        : { OR: [{ executiveId: session.id }, { isOrphan: true }] };

    const rows = await prisma.callLog.findMany({
      where,
      orderBy: { startedAt: "desc" },
    });
    return rows.map(serializeCallLog);
  },

  async create(
    session: AuthenticatedSession,
    input: {
      provider: CallingProvider;
      entityType: EntityType;
      entityId: string;
      entityName: string;
      phoneNumber: string;
      status: CallLog["status"];
      outcome: CallOutcome;
      durationSeconds: number;
      notes: string;
    },
  ): Promise<CallLog> {
    const validEntityId = isValidObjectId(input.entityId) ? input.entityId : null;
    const row = await prisma.callLog.create({
      data: {
        provider: input.provider,
        entityType: input.entityType,
        entityId: validEntityId,
        entityName: input.entityName.trim(),
        phoneNumber: input.phoneNumber.trim(),
        executiveId: session.id,
        executiveName: session.name,
        status: input.status,
        outcome: input.outcome,
        durationSeconds: Math.max(0, Math.round(input.durationSeconds)),
        notes: input.notes.trim(),
        isOrphan: !validEntityId,
      },
    });

    if (validEntityId && input.entityType === "LEAD") {
      await prisma.lead.update({
        where: { id: validEntityId },
        data: { lastCallAt: row.startedAt },
      });
    }

    if (validEntityId) {
      await prisma.activityEntry.create({
        data: {
          entityType: input.entityType,
          entityId: validEntityId,
          kind: "CALL",
          title: `Logged ${input.provider} Call (${input.outcome.replace(/_/g, " ")})`,
          description: input.notes.trim() || `Duration: ${input.durationSeconds}s`,
          actorName: session.name,
        },
      });
    }

    return serializeCallLog(row);
  },

  async updateNotes(
    session: AuthenticatedSession,
    callIdRaw: string,
    patch: { outcome: CallOutcome; notes: string },
  ): Promise<CallLog> {
    const id = assertValidObjectId(callIdRaw, "Call log");
    const existing = await prisma.callLog.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "NOT_FOUND", "Call record not found.");

    if (session.role !== "SUPER_ADMIN" && existing.executiveId !== session.id && !existing.isOrphan) {
      throw new ApiError(403, "FORBIDDEN", "You can only update notes for your own call logs.");
    }

    const updated = await prisma.callLog.update({
      where: { id },
      data: {
        outcome: patch.outcome,
        notes: patch.notes.trim(),
      },
    });
    return serializeCallLog(updated);
  },

  async convertOrphanToLead(
    session: AuthenticatedSession,
    callIdRaw: string,
    input: {
      fullName: string;
      businessName: string;
      email: string;
      serviceCategory: string;
      assignedToId: string | null;
    },
  ): Promise<Lead> {
    const callId = assertValidObjectId(callIdRaw, "Call log");
    const call = await prisma.callLog.findUnique({ where: { id: callId } });
    if (!call) throw new ApiError(404, "NOT_FOUND", "Call record not found.");

    const stage =
      (await prisma.pipelineStage.findFirst({ where: { scope: "LEAD", slug: "contacted" } })) ??
      (await prisma.pipelineStage.findFirst({ where: { scope: "LEAD" }, orderBy: { order: "asc" } }));
    if (!stage) throw new ApiError(500, "STAGE_MISSING", "No lead pipeline stage found.");

    const owner = isValidObjectId(input.assignedToId)
      ? await prisma.user.findUnique({
          where: { id: input.assignedToId },
          select: { id: true, name: true, role: true },
        })
      : null;

    const draftScore = calculateLeadScore(
      {
        email: input.email,
        phone: call.phoneNumber,
        priority: "HIGH",
        temperature: "WARM",
        stageId: stage.id,
        estimatedValueInr: 35000,
        lastCallAt: call.startedAt.toISOString(),
      },
      stage.slug,
    );

    const leadData = {
      fullName: input.fullName.trim(),
      businessName: input.businessName.trim(),
      email: input.email.trim().toLowerCase(),
      phone: call.phoneNumber,
      serviceCategory: input.serviceCategory.trim(),
      source: "COLD_CALL",
      priority: "HIGH",
      temperature: "WARM",
      leadScore: draftScore,
      tags: ["From Inbound Call"],
      stageId: stage.id,
      assignedToId: owner?.id ?? null,
      assignedToName: owner?.name ?? null,
      mergedIntoLeadId: null,
      estimatedValueInr: 35000,
      notesSummary: call.notes || "Converted from inbound helpline call.",
      lastCallAt: call.startedAt,
    };

    let newLead: Awaited<ReturnType<typeof prisma.lead.create>> | null = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        newLead = await prisma.lead.create({
          data: {
            leadCode: await generateNextLeadCode(attempt),
            ...leadData,
          },
        });
        break;
      } catch (err) {
        if (!isUniqueConstraintCollision(err, "leadCode") || attempt === 4) {
          throw err;
        }
      }
    }

    if (!newLead) {
      throw new ApiError(500, "LEAD_CREATE_FAILED", "Unable to generate unique lead reference.");
    }

    await Promise.all([
      prisma.callLog.update({
        where: { id: callId },
        data: {
          isOrphan: false,
          entityType: "LEAD",
          entityId: newLead.id,
          entityName: newLead.fullName,
        },
      }),
      prisma.activityEntry.create({
        data: {
          entityType: "LEAD",
          entityId: newLead.id,
          kind: "CALL",
          title: "Lead Created from Inbound Call",
          description: `Linked ${call.phoneNumber} call history to ${newLead.fullName}.`,
          actorName: session.name,
        },
      }),
      ...(owner && owner.id !== session.id
        ? [
            prisma.notification.create({
              data: {
                recipientRole: owner.role,
                recipientUserId: owner.id,
                category: "LEAD_ASSIGNED",
                title: "Inbound Call Assigned as Lead",
                message: `${newLead.fullName} (${call.phoneNumber}) assigned from call logs.`,
                entityType: "LEAD",
                entityId: newLead.id,
              },
            }),
          ]
        : []),
    ]);

    return serializeLead(newLead);
  },
};
