import type {
  BrandSettings,
  CallingConnection,
  LeadSourceConfig,
  LeadSubSourceConfig,
  PipelineStage,
  SavedLeadView,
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

  await suite.runStep(
    "02.2 Admin creates dynamic Category, Service, Source, Sub-Source & notifyOnEntry Stage",
    async () => {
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

      const viewRes = await clients.admin.request<SavedLeadView>("/api/leads/views", {
        method: "POST",
        body: JSON.stringify({
          name: `${ctx.runTag} Hot View`,
          quickFilter: "hot",
          stageFilter: "all",
          sourceFilter: source.code,
          temperatureFilter: "HOT",
        }),
      });
      assertEqual(viewRes.status, 201, "SavedLeadView creation failed");
      if (viewRes.data) ctx.createdSavedViewIds.push(viewRes.data.id);
    },
  );

  await suite.runStep("02.3 Branding settings & calling connections round-trip cleanly", async () => {
    const origBrand = await clients.admin.request<BrandSettings>("/api/settings/branding");
    assertEqual(origBrand.status, 200, "GET branding failed");
    assert(origBrand.data, "Branding data missing");

    const updatedBrand = await clients.admin.request<BrandSettings>("/api/settings/branding", {
      method: "PATCH",
      body: JSON.stringify({
        ...origBrand.data,
        companyName: `${origBrand.data.companyName} QA`,
      }),
    });
    assertEqual(updatedBrand.status, 200, "PATCH branding failed");
    assertEqual(updatedBrand.data?.companyName, `${origBrand.data.companyName} QA`, "Updated brand name mismatch");

    // Restore original branding immediately
    await clients.admin.request("/api/settings/branding", {
      method: "PATCH",
      body: JSON.stringify(origBrand.data),
    });

    const toggle1 = await clients.admin.request<CallingConnection[]>("/api/settings/calling", {
      method: "PATCH",
      body: JSON.stringify({ provider: "ZOOM_PHONE" }),
    });
    assertEqual(toggle1.status, 200, "Calling toggle failed");
    // Toggle back to preserve initial workspace connection state
    await clients.admin.request("/api/settings/calling", {
      method: "PATCH",
      body: JSON.stringify({ provider: "ZOOM_PHONE" }),
    });
  });

  return { category, service, source, subSource, notifyStage };
}
