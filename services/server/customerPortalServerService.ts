import {
  ApiError,
  assertValidObjectId,
  prisma,
  type AuthenticatedSession,
} from "@/lib/server";
import type { Customer, CustomerPortalOverview } from "@/types";
import { serializeCustomer } from "./serializers";

export const customerPortalServerService = {
  async listCustomers(session: AuthenticatedSession): Promise<Customer[]> {
    const where = session.role === "SUPER_ADMIN" ? {} : { assignedToId: session.id };
    const rows = await prisma.customer.findMany({ where, orderBy: { convertedAt: "desc" } });
    return rows.map(serializeCustomer);
  },

  async getCustomerById(session: AuthenticatedSession, idRaw: string): Promise<Customer | null> {
    const id = assertValidObjectId(idRaw, "Customer");
    const row = await prisma.customer.findUnique({ where: { id } });
    if (!row) return null;
    if (session.role !== "SUPER_ADMIN" && row.assignedToId !== session.id) {
      throw new ApiError(403, "FORBIDDEN", "Access denied to customer record.");
    }
    return serializeCustomer(row);
  },

  async togglePortal(session: AuthenticatedSession, customerIdRaw: string): Promise<Customer> {
    const id = assertValidObjectId(customerIdRaw, "Customer");
    const current = await prisma.customer.findUnique({ where: { id } });
    if (!current) throw new ApiError(404, "NOT_FOUND", "Customer record not found.");
    if (session.role !== "SUPER_ADMIN" && current.assignedToId !== session.id) {
      throw new ApiError(403, "FORBIDDEN", "Access denied to modify this customer's portal status.");
    }

    const updated = await prisma.customer.update({
      where: { id },
      data: { portalEnabled: !current.portalEnabled },
    });

    if (current.userId) {
      await prisma.user.update({
        where: { id: current.userId },
        data: { active: !current.portalEnabled },
      });
    }

    return serializeCustomer(updated);
  },

  async updateCustomerStage(
    session: AuthenticatedSession,
    customerIdRaw: string,
    customerStageIdRaw: string,
    officialMessage?: string,
  ): Promise<Customer> {
    const id = assertValidObjectId(customerIdRaw, "Customer");
    const stageId = assertValidObjectId(customerStageIdRaw, "Stage");

    const [customer, stage] = await Promise.all([
      prisma.customer.findUnique({ where: { id } }),
      prisma.pipelineStage.findUnique({ where: { id: stageId } }),
    ]);

    if (!customer) throw new ApiError(404, "NOT_FOUND", "Customer record not found.");
    if (session.role !== "SUPER_ADMIN" && customer.assignedToId !== session.id) {
      throw new ApiError(403, "FORBIDDEN", "Access denied to modify this customer's compliance stage.");
    }
    if (!stage || stage.scope !== "CUSTOMER") {
      throw new ApiError(400, "INVALID_STAGE", "Select a valid Customer Compliance stage.");
    }

    const updated = await prisma.customer.update({
      where: { id },
      data: { customerStageId: stageId },
    });

    const trimmedMsg = officialMessage?.trim();
    if (trimmedMsg) {
      await prisma.portalUpdate.create({
        data: {
          customerId: id,
          title: `Stage Updated: ${stage.name}`,
          message: trimmedMsg,
          stageLabel: stage.name,
          createdByName: session.name,
        },
      });

      if (customer.userId) {
        await prisma.notification.create({
          data: {
            recipientRole: "CUSTOMER",
            recipientUserId: customer.userId,
            category: "PORTAL_UPDATE",
            title: `Status updated: ${stage.name}`,
            message: trimmedMsg,
            entityType: "CUSTOMER",
            entityId: id,
          },
        });
      }
    }

    await prisma.activityEntry.create({
      data: {
        entityType: "CUSTOMER",
        entityId: id,
        kind: "STAGE_CHANGE",
        title: `Customer Stage Updated: ${stage.name}`,
        description: trimmedMsg || "Updated compliance progress milestone.",
        actorName: session.name,
      },
    });

    return serializeCustomer(updated);
  },

  /**
   * Strictly client-safe projection: NEVER returns internalNotesSummary,
   * executive call logs, leadScore, or private internal CRM tasks.
   */
  async getPortalOverviewForUser(session: AuthenticatedSession): Promise<CustomerPortalOverview> {
    const customer =
      (await prisma.customer.findFirst({
        where: { userId: session.id },
        select: {
          id: true,
          customerCode: true,
          fullName: true,
          businessName: true,
          email: true,
          phone: true,
          serviceCategory: true,
          customerStageId: true,
          portalEnabled: true,
        },
      })) ??
      (session.role === "SUPER_ADMIN"
        ? await prisma.customer.findFirst({
            orderBy: { convertedAt: "asc" },
            select: {
              id: true,
              customerCode: true,
              fullName: true,
              businessName: true,
              email: true,
              phone: true,
              serviceCategory: true,
              customerStageId: true,
              portalEnabled: true,
            },
          })
        : null);

    if (!customer) {
      throw new ApiError(404, "PORTAL_NOT_FOUND", "No Customer Portal profile is linked to this user.");
    }

    if (session.role === "CUSTOMER" && !customer.portalEnabled) {
      throw new ApiError(403, "PORTAL_PAUSED", "Portal access is currently paused. Contact Tax Beam support.");
    }

    const [stages, updates] = await Promise.all([
      prisma.pipelineStage.findMany({ where: { scope: "CUSTOMER" }, orderBy: { order: "asc" } }),
      prisma.portalUpdate.findMany({
        where: { customerId: customer.id },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
    ]);

    const currentStage = stages.find((s) => s.id === customer.customerStageId) ?? stages[0];
    const activeOrder = currentStage?.order ?? 1;

    return {
      customerCode: customer.customerCode,
      fullName: customer.fullName,
      businessName: customer.businessName,
      email: customer.email,
      phone: customer.phone,
      serviceCategory: customer.serviceCategory,
      currentStageLabel: currentStage?.name ?? "Onboarding Started",
      milestones: stages.map((st) => ({
        id: st.id,
        label: st.name,
        completed: st.order < activeOrder || Boolean(st.isTerminalWon && st.order === activeOrder),
        current: st.order === activeOrder && !st.isTerminalWon,
        updatedAt: st.order <= activeOrder ? st.updatedAt.toISOString() : null,
      })),
      statusUpdates: updates.map((u) => ({
        id: u.id,
        title: u.title,
        message: u.message,
        stageLabel: u.stageLabel,
        createdAt: u.createdAt.toISOString(),
      })),
    };
  },

  async updatePortalProfile(
    session: AuthenticatedSession,
    patch: { fullName: string; phone: string },
  ): Promise<CustomerPortalOverview> {
    const customer = await prisma.customer.findFirst({ where: { userId: session.id } });
    if (!customer) {
      throw new ApiError(404, "PORTAL_NOT_FOUND", "No linked customer account found.");
    }
    if (session.role === "CUSTOMER" && !customer.portalEnabled) {
      throw new ApiError(403, "PORTAL_PAUSED", "Portal access is currently paused. Contact Tax Beam support.");
    }

    await Promise.all([
      prisma.customer.update({
        where: { id: customer.id },
        data: { fullName: patch.fullName.trim(), phone: patch.phone.trim() },
      }),
      prisma.user.update({
        where: { id: session.id },
        data: { name: patch.fullName.trim(), phone: patch.phone.trim() },
      }),
    ]);

    return this.getPortalOverviewForUser(session);
  },
};
