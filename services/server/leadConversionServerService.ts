import { ROLE_DEFAULT_PERMISSIONS } from "@/constants";
import { calculateLeadScore } from "@/lib";
import {
  ApiError,
  assertLeadScopeAccess,
  assertValidObjectId,
  cleanOptionalString,
  hashPassword,
  isValidObjectId,
  prisma,
  type AuthenticatedSession,
} from "@/lib/server";
import type { ConvertLeadValues } from "@/lib/validations";
import type { LeadConversionResult } from "@/types";
import { serializeLead } from "./serializers";

async function nextCustomerCode(attempt = 0): Promise<string> {
  const rows = await prisma.customer.findMany({ select: { customerCode: true } });
  let maxNumber = 40;
  for (const row of rows) {
    const match = /^TB-C-(\d+)$/i.exec(row.customerCode);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNumber) maxNumber = parsed;
    }
  }
  return `TB-C-${String(maxNumber + 1 + attempt).padStart(3, "0")}`;
}

export const leadConversionServerService = {
  async convertToCustomer(
    session: AuthenticatedSession,
    leadIdRaw: string,
    input: ConvertLeadValues,
  ): Promise<LeadConversionResult> {
    const leadId = assertValidObjectId(leadIdRaw, "Lead");
    const lead = await prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) throw new ApiError(404, "NOT_FOUND", "Lead record not found.");
    assertLeadScopeAccess(session, lead);

    if (lead.convertedCustomerId) {
      throw new ApiError(409, "ALREADY_CONVERTED", "This lead has already been converted to a Customer.");
    }

    const customerStageId = isValidObjectId(input.customerStageId)
      ? input.customerStageId
      : (
          await prisma.pipelineStage.findFirst({
            where: { scope: "CUSTOMER" },
            orderBy: { order: "asc" },
          })
        )?.id;

    if (!customerStageId) {
      throw new ApiError(500, "STAGE_MISSING", "No customer compliance stage exists.");
    }

    const customerStage = await prisma.pipelineStage.findUnique({ where: { id: customerStageId } });
    const tempPassword = input.temporaryPassword?.trim() || "TaxBeam@2026";
    const clientEmail = lead.email.trim().toLowerCase();

    let portalUser = await prisma.user.findUnique({ where: { email: clientEmail } });
    if (!portalUser) {
      const passwordHash = await hashPassword(tempPassword);
      portalUser = await prisma.user.create({
        data: {
          name: lead.fullName,
          email: clientEmail,
          phone: lead.phone,
          passwordHash,
          role: "CUSTOMER",
          active: input.portalEnabled,
          permissions: [...ROLE_DEFAULT_PERMISSIONS.CUSTOMER],
        },
      });
    }

    let customer: Awaited<ReturnType<typeof prisma.customer.create>> | null = null;
    let customerCode = "";
    const normalizedGst = cleanOptionalString(input.gstOrPanRef)?.toUpperCase() ?? lead.gstOrPanRef;

    for (let attempt = 0; attempt < 5; attempt++) {
      customerCode = await nextCustomerCode(attempt);
      try {
        customer = await prisma.customer.create({
          data: {
            customerCode,
            fullName: lead.fullName,
            businessName: lead.businessName,
            email: clientEmail,
            phone: lead.phone,
            gstOrPanRef: normalizedGst,
            serviceCategory: lead.serviceCategory,
            customerStageId,
            assignedToId: lead.assignedToId,
            assignedToName: lead.assignedToName,
            sourceLeadId: lead.id,
            userId: portalUser.id,
            portalEnabled: input.portalEnabled,
            internalNotesSummary: lead.notesSummary,
          },
        });
        break;
      } catch (err) {
        const isUniqueCollision =
          typeof err === "object" &&
          err !== null &&
          (err as { code?: unknown }).code === "P2002";
        if (!isUniqueCollision || attempt === 4) {
          throw err;
        }
      }
    }

    if (!customer) {
      throw new ApiError(500, "CUSTOMER_CREATE_FAILED", "Unable to generate unique customer code.");
    }

    const wonStage =
      (await prisma.pipelineStage.findFirst({ where: { scope: "LEAD", isTerminalWon: true } })) ??
      (await prisma.pipelineStage.findFirst({ where: { scope: "LEAD" }, orderBy: { order: "desc" } }));

    const nextStageId = wonStage?.id ?? lead.stageId;
    const dto = serializeLead({ ...lead, stageId: nextStageId, convertedCustomerId: customer.id });
    const score = calculateLeadScore(dto, wonStage?.slug);

    await prisma.lead.update({
      where: { id: leadId },
      data: {
        stageId: nextStageId,
        convertedCustomerId: customer.id,
        leadScore: score,
      },
    });

    await Promise.all([
      prisma.portalUpdate.create({
        data: {
          customerId: customer.id,
          title: `Onboarding Initiated: ${customerStage?.name ?? "Started"}`,
          message: `Welcome to Tax Beam! Your ${lead.serviceCategory} engagement is now active on the portal.`,
          stageLabel: customerStage?.name ?? "Onboarding Started",
          createdByName: session.name,
        },
      }),
      prisma.task.updateMany({
        where: { entityType: "LEAD", entityId: leadId },
        data: { entityType: "CUSTOMER", entityId: customer.id },
      }),
      prisma.followUp.updateMany({
        where: { entityType: "LEAD", entityId: leadId },
        data: { entityType: "CUSTOMER", entityId: customer.id },
      }),
      prisma.activityEntry.create({
        data: {
          entityType: "LEAD",
          entityId: leadId,
          kind: "CONVERSION",
          title: `Converted to Customer (${customerCode})`,
          description: `Portal access ${input.portalEnabled ? "enabled" : "paused"}. Tasks & follow-ups migrated.`,
          actorName: session.name,
        },
      }),
      prisma.notification.create({
        data: {
          recipientRole: "CUSTOMER",
          recipientUserId: portalUser.id,
          category: "PORTAL_UPDATE",
          title: `Welcome to Tax Beam Portal (${customerCode})`,
          message: `Your ${lead.serviceCategory} portal account is ready.`,
          entityType: "CUSTOMER",
          entityId: customer.id,
        },
      }),
    ]);

    return {
      customerId: customer.id,
      customerCode,
      portalEmail: clientEmail,
      temporaryPassword: tempPassword,
    };
  },
};
