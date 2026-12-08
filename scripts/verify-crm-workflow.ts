import { prisma } from "@/lib/server";
import { VerificationSuite } from "./test-harness/assertions";
import { createTestContext, type TestContext } from "./test-harness/config";
import { runAuthAndRbacScenario } from "./test-harness/scenarios/01-auth-and-rbac";
import { runSettingsAndCatalogScenario } from "./test-harness/scenarios/02-settings-catalog";
import { runLeadsLifecycleScenario } from "./test-harness/scenarios/03-leads-lifecycle";
import { runCallsTasksFollowUpsScenario } from "./test-harness/scenarios/04-calls-tasks-followups";
import { runConversionAndPortalScenario } from "./test-harness/scenarios/05-conversion-portal";
import { runReportsScopingScenario } from "./test-harness/scenarios/06-reports-scoping";

async function cleanupSyntheticTestRecords(ctx: TestContext): Promise<void> {
  console.log(`\nCleaning up synthetic verification data (${ctx.runTag})...`);
  const entityIds = [...ctx.createdLeadIds, ...ctx.createdCustomerIds];

  if (entityIds.length > 0) {
    await Promise.all([
      prisma.activityEntry.deleteMany({ where: { entityId: { in: entityIds } } }),
      prisma.stageChangeLog.deleteMany({ where: { entityId: { in: entityIds } } }),
      prisma.leadAttachment.deleteMany({ where: { leadId: { in: entityIds } } }),
      prisma.notification.deleteMany({ where: { entityId: { in: entityIds } } }),
      prisma.followUp.deleteMany({ where: { entityId: { in: entityIds } } }),
      prisma.task.deleteMany({ where: { entityId: { in: entityIds } } }),
    ]);
  }

  if (ctx.createdCustomerIds.length > 0) {
    await Promise.all([
      prisma.portalUpdate.deleteMany({ where: { customerId: { in: ctx.createdCustomerIds } } }),
      prisma.customer.deleteMany({ where: { id: { in: ctx.createdCustomerIds } } }),
    ]);
  }

  await Promise.all([
    ...(ctx.createdCallIds.length > 0
      ? [prisma.callLog.deleteMany({ where: { id: { in: ctx.createdCallIds } } })]
      : []),
    ...(ctx.createdTaskIds.length > 0
      ? [prisma.task.deleteMany({ where: { id: { in: ctx.createdTaskIds } } })]
      : []),
    ...(ctx.createdFollowUpIds.length > 0
      ? [prisma.followUp.deleteMany({ where: { id: { in: ctx.createdFollowUpIds } } })]
      : []),
    prisma.notification.deleteMany({
      where: {
        OR: [
          { title: { contains: ctx.runTag } },
          { message: { contains: ctx.runTag } },
          { title: "1 Lead(s) Assigned", createdAt: { gte: ctx.startedAt } },
          { title: "Inbound Call Assigned as Lead", createdAt: { gte: ctx.startedAt } },
        ],
      },
    }),
  ]);

  if (ctx.createdLeadIds.length > 0) {
    await prisma.lead.deleteMany({ where: { id: { in: ctx.createdLeadIds } } });
  }

  if (ctx.createdUserIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: ctx.createdUserIds } } });
  }

  await Promise.all([
    ...(ctx.createdStageIds.length > 0
      ? [prisma.pipelineStage.deleteMany({ where: { id: { in: ctx.createdStageIds } } })]
      : []),
    ...(ctx.createdSubSourceIds.length > 0
      ? [prisma.leadSubSource.deleteMany({ where: { id: { in: ctx.createdSubSourceIds } } })]
      : []),
    ...(ctx.createdSavedViewIds.length > 0
      ? [prisma.savedLeadView.deleteMany({ where: { id: { in: ctx.createdSavedViewIds } } })]
      : []),
    ...(ctx.createdSourceIds.length > 0
      ? [prisma.leadSource.deleteMany({ where: { id: { in: ctx.createdSourceIds } } })]
      : []),
    ...(ctx.createdServiceIds.length > 0
      ? [prisma.taxService.deleteMany({ where: { id: { in: ctx.createdServiceIds } } })]
      : []),
    ...(ctx.createdCategoryIds.length > 0
      ? [prisma.serviceCategory.deleteMany({ where: { id: { in: ctx.createdCategoryIds } } })]
      : []),
  ]);

  console.log("Cleanup complete. Seeded & existing workspace records preserved cleanly.");
}

async function main(): Promise<void> {
  const ctx = createTestContext();
  const suite = new VerificationSuite();

  console.log(`\nTaxBEAM E2E API & DB Workflow Verification (${ctx.runTag})`);
  console.log(`Target Server: ${ctx.baseUrl}`);

  try {
    const res = await fetch(`${ctx.baseUrl}/api/health`).catch(() => null);
    if (!res || !res.ok) {
      throw new Error(
        `Server is not reachable at ${ctx.baseUrl}. Start Next.js first ("pnpm run dev") or set VERIFY_BASE_URL.`,
      );
    }

    const clients = await runAuthAndRbacScenario(ctx, suite);
    const catalog = await runSettingsAndCatalogScenario(ctx, suite, clients);
    const leads = await runLeadsLifecycleScenario(ctx, suite, clients, catalog);
    const ops = await runCallsTasksFollowUpsScenario(ctx, suite, clients, catalog, leads);
    await runConversionAndPortalScenario(ctx, suite, clients, catalog, leads, ops);
    await runReportsScopingScenario(suite, clients);

    const summary = suite.printSummary();
    if (summary.failed > 0) {
      process.exitCode = 1;
    }
  } catch (err) {
    console.error("\nVerification aborted:", err instanceof Error ? err.message : err);
    suite.printSummary();
    process.exitCode = 1;
  } finally {
    await cleanupSyntheticTestRecords(ctx).catch((cleanupErr) => {
      console.error("Cleanup warning:", cleanupErr);
    });
    await prisma.$disconnect();
  }
}

void main();
