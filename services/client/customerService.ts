import { DEFAULT_PIPELINE_STAGES } from "@/constants";
import { MOCK_CUSTOMERS, MOCK_NOTIFICATIONS, MOCK_PORTAL_OVERVIEW } from "@/data";
import { TB_STORAGE_KEYS, apiRequest, isApiDataMode, readStorageJson, writeStorageJson } from "@/lib";
import type { AppNotification, Customer, CustomerPortalOverview, PipelineStage } from "@/types";

export const customerService = {
  async list(): Promise<Customer[]> {
    if (isApiDataMode) {
      return apiRequest<Customer[]>("/api/customers");
    }
    return readStorageJson<Customer[]>(TB_STORAGE_KEYS.CUSTOMERS, MOCK_CUSTOMERS);
  },

  async getById(id: string): Promise<Customer | null> {
    if (isApiDataMode) {
      const detail = await apiRequest<{ customer: Customer }>(`/api/customers/${id}`);
      return detail.customer;
    }
    const all = await this.list();
    return all.find((c) => c.id === id) ?? null;
  },

  async togglePortal(customerId: string): Promise<Customer | null> {
    if (isApiDataMode) {
      return apiRequest<Customer>(`/api/customers/${customerId}/portal`, { method: "PATCH" });
    }
    const all = await this.list();
    const now = new Date().toISOString();
    let updated: Customer | null = null;
    const next = all.map((c) => {
      if (c.id !== customerId) return c;
      updated = { ...c, portalEnabled: !c.portalEnabled, updatedAt: now };
      return updated;
    });
    writeStorageJson(TB_STORAGE_KEYS.CUSTOMERS, next);
    return updated;
  },

  async updateStage(customerId: string, customerStageId: string, officialMessage?: string): Promise<Customer | null> {
    if (isApiDataMode) {
      return apiRequest<Customer>(`/api/customers/${customerId}/stage`, {
        method: "PATCH",
        body: JSON.stringify({ customerStageId, officialMessage }),
      });
    }
    const all = await this.list();
    const stages = readStorageJson<PipelineStage[]>(TB_STORAGE_KEYS.STAGES, DEFAULT_PIPELINE_STAGES)
      .filter((s) => s.scope === "CUSTOMER")
      .sort((a, b) => a.order - b.order);
    const nextStage = stages.find((s) => s.id === customerStageId);
    const now = new Date().toISOString();
    let updatedCustomer: Customer | null = null;

    writeStorageJson(
      TB_STORAGE_KEYS.CUSTOMERS,
      all.map((c) => {
        if (c.id !== customerId) return c;
        updatedCustomer = { ...c, customerStageId, updatedAt: now };
        return updatedCustomer;
      }),
    );

    if (nextStage && updatedCustomer) {
      const cust: Customer = updatedCustomer;
      const portal = readStorageJson<CustomerPortalOverview>(TB_STORAGE_KEYS.PORTAL_OVERVIEW, MOCK_PORTAL_OVERVIEW);
      if (portal.customerCode === cust.customerCode || cust.id === "cust-001") {
        const activeOrder = nextStage.order;
        const nextMilestones = stages.map((st) => ({
          id: st.id,
          label: st.name,
          completed: st.order < activeOrder || Boolean(st.isTerminalWon && st.order === activeOrder),
          current: st.order === activeOrder && !st.isTerminalWon,
          updatedAt: st.order <= activeOrder ? now : null,
        }));

        const nextUpdates = officialMessage?.trim()
          ? [
              {
                id: `pu-${Date.now()}`,
                title: `Stage Updated: ${nextStage.name}`,
                message: officialMessage.trim(),
                stageLabel: nextStage.name,
                createdAt: now,
              },
              ...portal.statusUpdates,
            ]
          : portal.statusUpdates;

        writeStorageJson(TB_STORAGE_KEYS.PORTAL_OVERVIEW, {
          ...portal,
          currentStageLabel: nextStage.name,
          milestones: nextMilestones,
          statusUpdates: nextUpdates,
        });
      }

      if (officialMessage?.trim()) {
        const notes = readStorageJson<AppNotification[]>(TB_STORAGE_KEYS.NOTIFICATIONS, MOCK_NOTIFICATIONS);
        writeStorageJson(TB_STORAGE_KEYS.NOTIFICATIONS, [
          {
            id: `ntf-${Date.now()}`,
            recipientRole: "CUSTOMER",
            recipientUserId: "usr-cust-1",
            category: "PORTAL_UPDATE",
            title: `Status updated: ${nextStage.name}`,
            message: officialMessage.trim(),
            read: false,
            entityType: "CUSTOMER",
            entityId: customerId,
            createdAt: now,
          },
          ...notes,
        ]);
      }
    }

    return updatedCustomer;
  },

  async getPortalOverview(): Promise<CustomerPortalOverview> {
    if (isApiDataMode) {
      return apiRequest<CustomerPortalOverview>("/api/portal/overview");
    }
    return readStorageJson<CustomerPortalOverview>(TB_STORAGE_KEYS.PORTAL_OVERVIEW, MOCK_PORTAL_OVERVIEW);
  },

  async updatePortalProfile(patch: { fullName: string; phone: string }): Promise<CustomerPortalOverview> {
    if (isApiDataMode) {
      return apiRequest<CustomerPortalOverview>("/api/portal/overview", {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
    }
    const portal = await this.getPortalOverview();
    const updated = { ...portal, fullName: patch.fullName, phone: patch.phone };
    writeStorageJson(TB_STORAGE_KEYS.PORTAL_OVERVIEW, updated);
    return updated;
  },
};
