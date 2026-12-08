import type {
  LeadSourceConfig,
  LeadSubSourceConfig,
  PipelineStage,
  ServiceCategoryConfig,
  TaxServiceConfig,
} from "@/types";
import { assert, assertEqual, type VerificationSuite } from "../assertions";
import type { TestContext } from "../config";
import type { AuthenticatedClients } from "./01-auth-and-rbac";

export interface CatalogTestArtifacts {
  category: ServiceCategoryConfig;
  service: TaxServiceConfig;
  source: LeadSourceConfig;
  subSource: LeadSubSourceConfig;
  notifyStage: PipelineStage;
}

export async function runSettingsAndCatalogScenario(
  ctx: TestContext,
  suite: VerificationSuite,
  clients: AuthenticatedClients,
): Promise<CatalogTestArtifacts> {
  let category!: ServiceCategoryConfig;
  let service!: TaxServiceConfig;
  let source!: LeadSourceConfig;
  let subSource!: LeadSubSourceConfig;
  let notifyStage!: PipelineStage;

  await suite.runStep("02.1 Sales Executive blocked from mutating Admin Settings", async () => {
    const denied = await clients.rahul.request("/api/settings/stages", {
      method: "POST",
      body: JSON.stringify({
        name: `${ctx.runTag} Unauthorized`,
        scope: "LEAD",
        colorTone: "lime",
        notifyOnEntry: false,
      }),
    });
    assertEqual(denied.status, 403, "Sales Executive cannot create pipeline stage");
  });

  await suite.runStep("02.2 Admin creates dynamic Category, Service, Source, Sub-Source & notifyOnEntry Stage", async () => {
    const catRes = await clients.admin.request<ServiceCategoryConfig>("/api/catalog/categories", {
      method: "POST",
      body: JSON.stringify({
        name: `${ctx.runTag} Category`,
        code: `${ctx.runTag}_CAT`,
      }),
    });
    assertEqual(catRes.status, 201, "Category creation failed");
    assert(catRes.data, "Category payload missing");
    category = catRes.data;
    ctx.createdCategoryIds.push(category.id);

    const srvRes = await clients.admin.request<TaxServiceConfig>("/api/catalog/services", {
      method: "POST",
      body: JSON.stringify({
        categoryId: category.id,
        name: `${ctx.runTag} Tax Audit`,
        code: `${ctx.runTag}_SRV`,
        defaultFeeInr: 32000,
      }),
    });
    assertEqual(srvRes.status, 201, "Service creation failed");
    assert(srvRes.data, "Service payload missing");
    service = srvRes.data;
    ctx.createdServiceIds.push(service.id);

    const srcRes = await clients.admin.request<LeadSourceConfig>("/api/leads/sources", {
      method: "POST",
      body: JSON.stringify({
        name: `${ctx.runTag} Source`,
        code: `${ctx.runTag}_SRC`,
        colorHex: "#1B3B2B",
      }),
    });
    assertEqual(srcRes.status, 201, "Lead source creation failed");
    assert(srcRes.data, "Lead source payload missing");
    source = srcRes.data;
    ctx.createdSourceIds.push(source.id);

    const subRes = await clients.admin.request<LeadSubSourceConfig>("/api/leads/sub-sources", {
      method: "POST",
      body: JSON.stringify({
        sourceCode: source.code,
        name: `${ctx.runTag} Sub`,
        code: `${ctx.runTag}_SUB`,
      }),
    });
    assertEqual(subRes.status, 201, "Lead sub-source creation failed");
    assert(subRes.data, "Lead sub-source payload missing");
    subSource = subRes.data;
    ctx.createdSubSourceIds.push(subSource.id);

    const stgRes = await clients.admin.request<PipelineStage>("/api/settings/stages", {
      method: "POST",
      body: JSON.stringify({
        name: `${ctx.runTag} Review Alert`,
        scope: "LEAD",
        colorTone: "lime",
        notifyOnEntry: true,
      }),
    });
    assertEqual(stgRes.status, 201, "Stage creation failed");
    assert(stgRes.data, "Stage payload missing");
    notifyStage = stgRes.data;
    ctx.createdStageIds.push(notifyStage.id);
    assertEqual(notifyStage.notifyOnEntry, true, "Stage notifyOnEntry must be persisted true");
  });

  return { category, service, source, subSource, notifyStage };
}
