import {
  ApiError,
  assertValidObjectId,
  cleanOptionalString,
  normalizeCode,
  prisma,
  type AuthenticatedSession,
} from "@/lib/server";
import type {
  LeadSourceFormValues,
  LeadSubSourceFormValues,
  ServiceCategoryFormValues,
  TaxServiceFormValues,
} from "@/lib/validations";
import type {
  LeadSourceConfig,
  LeadSubSourceConfig,
  SavedLeadView,
  ServiceCategoryConfig,
  TaxServiceConfig,
} from "@/types";
import {
  serializeCategory,
  serializeLeadSource,
  serializeLeadSubSource,
  serializeSavedView,
  serializeTaxService,
} from "./serializers";

export const catalogServerService = {
  async listCategories(): Promise<ServiceCategoryConfig[]> {
    const rows = await prisma.serviceCategory.findMany({ orderBy: { order: "asc" } });
    return rows.map(serializeCategory);
  },

  async createCategory(input: ServiceCategoryFormValues): Promise<ServiceCategoryConfig> {
    const code = normalizeCode(input.code);
    const exists = await prisma.serviceCategory.findUnique({ where: { code } });
    if (exists) {
      throw new ApiError(409, "DUPLICATE_CODE", `Category code "${code}" already exists.`);
    }
    const count = await prisma.serviceCategory.count();
    const row = await prisma.serviceCategory.create({
      data: {
        code,
        name: input.name.trim(),
        description: cleanOptionalString(input.description),
        order: count + 1,
        active: true,
      },
    });
    return serializeCategory(row);
  },

  async updateCategory(
    idRaw: string,
    patch: Partial<{ name: string; code: string; description: string; active: boolean }>,
  ): Promise<ServiceCategoryConfig> {
    const id = assertValidObjectId(idRaw, "Category");
    const row = await prisma.serviceCategory.update({
      where: { id },
      data: {
        ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
        ...(patch.code !== undefined ? { code: normalizeCode(patch.code) } : {}),
        ...(patch.description !== undefined ? { description: cleanOptionalString(patch.description) } : {}),
        ...(patch.active !== undefined ? { active: patch.active } : {}),
      },
    });
    return serializeCategory(row);
  },

  async toggleCategory(idRaw: string): Promise<ServiceCategoryConfig> {
    const id = assertValidObjectId(idRaw, "Category");
    const current = await prisma.serviceCategory.findUnique({ where: { id } });
    if (!current) throw new ApiError(404, "NOT_FOUND", "Service category not found.");
    const updated = await prisma.serviceCategory.update({
      where: { id },
      data: { active: !current.active },
    });
    return serializeCategory(updated);
  },

  async reorderCategory(idRaw: string, direction: "up" | "down"): Promise<void> {
    const id = assertValidObjectId(idRaw, "Category");
    const sorted = await prisma.serviceCategory.findMany({ orderBy: { order: "asc" } });
    const idx = sorted.findIndex((c) => c.id === id);
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return;

    const a = sorted[idx];
    const b = sorted[swapIdx];
    await Promise.all([
      prisma.serviceCategory.update({ where: { id: a.id }, data: { order: b.order } }),
      prisma.serviceCategory.update({ where: { id: b.id }, data: { order: a.order } }),
    ]);
  },

  async deleteCategory(idRaw: string): Promise<void> {
    const id = assertValidObjectId(idRaw, "Category");
    await prisma.serviceCategory.delete({ where: { id } });
  },

  async listServices(): Promise<TaxServiceConfig[]> {
    const rows = await prisma.taxService.findMany({ orderBy: { order: "asc" } });
    return rows.map(serializeTaxService);
  },

  async createService(input: TaxServiceFormValues): Promise<TaxServiceConfig> {
    const categoryId = assertValidObjectId(input.categoryId, "Category");
    const code = normalizeCode(input.code);
    const exists = await prisma.taxService.findUnique({ where: { code } });
    if (exists) {
      throw new ApiError(409, "DUPLICATE_CODE", `Service code "${code}" already exists.`);
    }
    const count = await prisma.taxService.count({ where: { categoryId } });
    const row = await prisma.taxService.create({
      data: {
        categoryId,
        code,
        name: input.name.trim(),
        defaultFeeInr: Math.max(0, Math.round(input.defaultFeeInr)),
        order: count + 1,
        active: true,
      },
    });
    return serializeTaxService(row);
  },

  async updateService(
    idRaw: string,
    patch: Partial<{ categoryId: string; name: string; code: string; defaultFeeInr: number; active: boolean }>,
  ): Promise<TaxServiceConfig> {
    const id = assertValidObjectId(idRaw, "Service");
    const row = await prisma.taxService.update({
      where: { id },
      data: {
        ...(patch.categoryId !== undefined
          ? { categoryId: assertValidObjectId(patch.categoryId, "Category") }
          : {}),
        ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
        ...(patch.code !== undefined ? { code: normalizeCode(patch.code) } : {}),
        ...(patch.defaultFeeInr !== undefined ? { defaultFeeInr: Math.max(0, Math.round(patch.defaultFeeInr)) } : {}),
        ...(patch.active !== undefined ? { active: patch.active } : {}),
      },
    });
    return serializeTaxService(row);
  },

  async toggleService(idRaw: string): Promise<TaxServiceConfig> {
    const id = assertValidObjectId(idRaw, "Service");
    const current = await prisma.taxService.findUnique({ where: { id } });
    if (!current) throw new ApiError(404, "NOT_FOUND", "Tax service not found.");
    const updated = await prisma.taxService.update({
      where: { id },
      data: { active: !current.active },
    });
    return serializeTaxService(updated);
  },

  async deleteService(idRaw: string): Promise<void> {
    const id = assertValidObjectId(idRaw, "Service");
    await prisma.taxService.delete({ where: { id } });
  },

  async listSources(): Promise<LeadSourceConfig[]> {
    const rows = await prisma.leadSource.findMany({ orderBy: { createdAt: "asc" } });
    return rows.map(serializeLeadSource);
  },

  async createSource(input: LeadSourceFormValues): Promise<LeadSourceConfig> {
    const code = normalizeCode(input.code);
    const exists = await prisma.leadSource.findUnique({ where: { code } });
    if (exists) {
      throw new ApiError(409, "DUPLICATE_CODE", `Lead source code "${code}" already exists.`);
    }
    const row = await prisma.leadSource.create({
      data: {
        code,
        name: input.name.trim(),
        colorHex: input.colorHex,
        active: true,
      },
    });
    return serializeLeadSource(row);
  },

  async updateSource(
    idRaw: string,
    patch: Partial<{ name: string; code: string; colorHex: string; active: boolean }>,
  ): Promise<LeadSourceConfig> {
    const id = assertValidObjectId(idRaw, "Lead source");
    const row = await prisma.leadSource.update({
      where: { id },
      data: {
        ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
        ...(patch.code !== undefined ? { code: normalizeCode(patch.code) } : {}),
        ...(patch.colorHex !== undefined ? { colorHex: patch.colorHex } : {}),
        ...(patch.active !== undefined ? { active: patch.active } : {}),
      },
    });
    return serializeLeadSource(row);
  },

  async toggleSource(idRaw: string): Promise<LeadSourceConfig> {
    const id = assertValidObjectId(idRaw, "Lead source");
    const current = await prisma.leadSource.findUnique({ where: { id } });
    if (!current) throw new ApiError(404, "NOT_FOUND", "Lead source not found.");
    const updated = await prisma.leadSource.update({
      where: { id },
      data: { active: !current.active },
    });
    return serializeLeadSource(updated);
  },

  async deleteSource(idRaw: string): Promise<void> {
    const id = assertValidObjectId(idRaw, "Lead source");
    const target = await prisma.leadSource.findUnique({ where: { id } });
    if (!target) return;
    await prisma.leadSubSource.deleteMany({ where: { sourceCode: target.code } });
    await prisma.leadSource.delete({ where: { id } });
  },

  async listSubSources(): Promise<LeadSubSourceConfig[]> {
    const rows = await prisma.leadSubSource.findMany({ orderBy: { createdAt: "asc" } });
    return rows.map(serializeLeadSubSource);
  },

  async createSubSource(input: LeadSubSourceFormValues): Promise<LeadSubSourceConfig> {
    const code = normalizeCode(input.code);
    const exists = await prisma.leadSubSource.findUnique({ where: { code } });
    if (exists) {
      throw new ApiError(409, "DUPLICATE_CODE", `Sub-source code "${code}" already exists.`);
    }
    const row = await prisma.leadSubSource.create({
      data: {
        sourceCode: normalizeCode(input.sourceCode),
        code,
        name: input.name.trim(),
        active: true,
      },
    });
    return serializeLeadSubSource(row);
  },

  async toggleSubSource(idRaw: string): Promise<LeadSubSourceConfig> {
    const id = assertValidObjectId(idRaw, "Sub-source");
    const current = await prisma.leadSubSource.findUnique({ where: { id } });
    if (!current) throw new ApiError(404, "NOT_FOUND", "Sub-source not found.");
    const updated = await prisma.leadSubSource.update({
      where: { id },
      data: { active: !current.active },
    });
    return serializeLeadSubSource(updated);
  },

  async deleteSubSource(idRaw: string): Promise<void> {
    const id = assertValidObjectId(idRaw, "Sub-source");
    await prisma.leadSubSource.delete({ where: { id } });
  },

  async listSavedViews(session: AuthenticatedSession): Promise<SavedLeadView[]> {
    const rows = await prisma.savedLeadView.findMany({
      where: {
        OR: [{ userId: null }, { userId: { isSet: false } }, { userId: session.id }],
      },
      orderBy: { createdAt: "asc" },
    });
    return rows.map(serializeSavedView);
  },

  async saveView(
    session: AuthenticatedSession,
    input: Omit<SavedLeadView, "id">,
  ): Promise<SavedLeadView> {
    const row = await prisma.savedLeadView.create({
      data: {
        userId: session.id,
        name: input.name.trim(),
        quickFilter: input.quickFilter,
        stageFilter: input.stageFilter,
        sourceFilter: input.sourceFilter,
        temperatureFilter: input.temperatureFilter,
      },
    });
    return serializeSavedView(row);
  },
};
