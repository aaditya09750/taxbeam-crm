import { MOCK_SERVICE_CATEGORIES, MOCK_TAX_SERVICES } from "@/data";
import { TB_STORAGE_KEYS, apiRequest, isApiDataMode, readStorageJson, writeStorageJson } from "@/lib";
import type { ServiceCategoryFormValues, TaxServiceFormValues } from "@/lib/validations";
import type { ServiceCategoryConfig, TaxServiceConfig } from "@/types";

function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_]+/g, "_");
}

export const catalogService = {
  async listCategories(): Promise<ServiceCategoryConfig[]> {
    if (isApiDataMode) {
      return apiRequest<ServiceCategoryConfig[]>("/api/catalog/categories");
    }
    const list = readStorageJson<ServiceCategoryConfig[]>(
      TB_STORAGE_KEYS.SERVICE_CATEGORIES,
      MOCK_SERVICE_CATEGORIES,
    );
    return [...list].sort((a, b) => a.order - b.order);
  },

  async createCategory(input: ServiceCategoryFormValues): Promise<ServiceCategoryConfig> {
    if (isApiDataMode) {
      return apiRequest<ServiceCategoryConfig>("/api/catalog/categories", {
        method: "POST",
        body: JSON.stringify(input),
      });
    }
    const existing = await this.listCategories();
    const created: ServiceCategoryConfig = {
      id: `cat-${Date.now()}`,
      code: normalizeCode(input.code),
      name: input.name.trim(),
      description: input.description?.trim() || undefined,
      order: existing.length + 1,
      active: true,
    };
    writeStorageJson(TB_STORAGE_KEYS.SERVICE_CATEGORIES, [...existing, created]);
    return created;
  },

  async updateCategory(
    id: string,
    patch: Partial<Pick<ServiceCategoryConfig, "name" | "code" | "description" | "active">>,
  ): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/catalog/categories/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      return;
    }
    const existing = await this.listCategories();
    writeStorageJson(
      TB_STORAGE_KEYS.SERVICE_CATEGORIES,
      existing.map((cat) =>
        cat.id === id
          ? {
              ...cat,
              ...patch,
              code: patch.code ? normalizeCode(patch.code) : cat.code,
            }
          : cat,
      ),
    );
  },

  async toggleCategory(id: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/catalog/categories/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ toggle: true }),
      });
      return;
    }
    const existing = await this.listCategories();
    writeStorageJson(
      TB_STORAGE_KEYS.SERVICE_CATEGORIES,
      existing.map((cat) => (cat.id === id ? { ...cat, active: !cat.active } : cat)),
    );
  },

  async reorderCategory(id: string, direction: "up" | "down"): Promise<void> {
    if (isApiDataMode) {
      await apiRequest("/api/catalog/categories/reorder", {
        method: "POST",
        body: JSON.stringify({ id, direction }),
      });
      return;
    }
    const sorted = await this.listCategories();
    const idx = sorted.findIndex((c) => c.id === id);
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return;

    const current = { ...sorted[idx] };
    const sibling = { ...sorted[swapIdx] };
    const prevOrder = current.order;
    current.order = sibling.order;
    sibling.order = prevOrder;

    const next = sorted.map((c) => (c.id === current.id ? current : c.id === sibling.id ? sibling : c));
    writeStorageJson(TB_STORAGE_KEYS.SERVICE_CATEGORIES, next);
  },

  async deleteCategory(id: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/catalog/categories/${id}`, { method: "DELETE" });
      return;
    }
    const existing = await this.listCategories();
    writeStorageJson(
      TB_STORAGE_KEYS.SERVICE_CATEGORIES,
      existing.filter((c) => c.id !== id),
    );
    const services = await this.listServices();
    writeStorageJson(
      TB_STORAGE_KEYS.TAX_SERVICES,
      services.filter((s) => s.categoryId !== id),
    );
  },

  async listServices(): Promise<TaxServiceConfig[]> {
    if (isApiDataMode) {
      return apiRequest<TaxServiceConfig[]>("/api/catalog/services");
    }
    const list = readStorageJson<TaxServiceConfig[]>(TB_STORAGE_KEYS.TAX_SERVICES, MOCK_TAX_SERVICES);
    return [...list].sort((a, b) => a.order - b.order);
  },

  async createService(input: TaxServiceFormValues): Promise<TaxServiceConfig> {
    if (isApiDataMode) {
      return apiRequest<TaxServiceConfig>("/api/catalog/services", {
        method: "POST",
        body: JSON.stringify(input),
      });
    }
    const existing = await this.listServices();
    const categoryCount = existing.filter((s) => s.categoryId === input.categoryId).length;
    const created: TaxServiceConfig = {
      id: `srv-${Date.now()}`,
      categoryId: input.categoryId,
      code: normalizeCode(input.code),
      name: input.name.trim(),
      defaultFeeInr: Number.isFinite(input.defaultFeeInr) ? input.defaultFeeInr : 0,
      order: categoryCount + 1,
      active: true,
    };
    writeStorageJson(TB_STORAGE_KEYS.TAX_SERVICES, [...existing, created]);
    return created;
  },

  async updateService(
    id: string,
    patch: Partial<Pick<TaxServiceConfig, "categoryId" | "name" | "code" | "defaultFeeInr" | "active">>,
  ): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/catalog/services/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      return;
    }
    const existing = await this.listServices();
    writeStorageJson(
      TB_STORAGE_KEYS.TAX_SERVICES,
      existing.map((srv) =>
        srv.id === id
          ? {
              ...srv,
              ...patch,
              code: patch.code ? normalizeCode(patch.code) : srv.code,
            }
          : srv,
      ),
    );
  },

  async toggleService(id: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/catalog/services/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ toggle: true }),
      });
      return;
    }
    const existing = await this.listServices();
    writeStorageJson(
      TB_STORAGE_KEYS.TAX_SERVICES,
      existing.map((srv) => (srv.id === id ? { ...srv, active: !srv.active } : srv)),
    );
  },

  async deleteService(id: string): Promise<void> {
    if (isApiDataMode) {
      await apiRequest(`/api/catalog/services/${id}`, { method: "DELETE" });
      return;
    }
    const existing = await this.listServices();
    writeStorageJson(
      TB_STORAGE_KEYS.TAX_SERVICES,
      existing.filter((s) => s.id !== id),
    );
  },
};
