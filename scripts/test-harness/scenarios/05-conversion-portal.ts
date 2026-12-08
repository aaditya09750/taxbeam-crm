import { prisma } from "@/lib/server";
import type {
  ActivityEntry,
  AppNotification,
  Customer,
  CustomerPortalOverview,
  Lead,
  LeadConversionResult,
  PipelineStage,
  StageChangeLog,
} from "@/types";
import { assert, assertEqual, type VerificationSuite } from "../assertions";
import type { TestContext } from "../config";
import { RoleHttpClient } from "../httpClient";
import type { AuthenticatedClients } from "./01-auth-and-rbac";
import type { CatalogTestArtifacts } from "./02-settings-catalog";
import type { LeadTestArtifacts } from "./03-leads-lifecycle";
import type { OperationsTestArtifacts } from "./04-calls-tasks-followups";

export async function runConversionAndPortalScenario(
  ctx: TestContext,
  suite: VerificationSuite,
  clients: AuthenticatedClients,
  catalog: CatalogTestArtifacts,
  leads: LeadTestArtifacts,
  ops: OperationsTestArtifacts,
): Promise<string> {
  let customerId = "";
  const portalPassword = `Client@${ctx.runTag.slice(-4)}9`;

  await suite.runStep(
    "05.1 Moving Lead to notifyOnEntry stage creates StageChangeLog & STAGE_CHANGE Notification",
    async () => {
      const moveRes = await clients.rahul.request<Lead>(`/api/leads/${leads.rahulLead.id}`, {
        method: "PATCH",
        body: JSON.stringify({ stageId: catalog.notifyStage.id }),
      });
      assertEqual(moveRes.status, 200, "Stage transition failed");
      assertEqual(moveRes.data?.stageId, catalog.notifyStage.id, "Stage ID mismatch");

      const stageLogs = await prisma.stageChangeLog.findMany({
        where: { entityId: leads.rahulLead.id },
      });
      assert(stageLogs.length >= 1, "StageChangeLog record missing after transition");

      const stageNotifs = await prisma.notification.findMany({
        where: { entityId: leads.rahulLead.id, category: "STAGE_CHANGE" },
      });
      assert(stageNotifs.length >= 1, "STAGE_CHANGE notification expected when notifyOnEntry=true");
    },
  );

  await suite.runStep("05.2 Convert Lead -> Customer migrates Tasks, Follow-Ups & creates Portal account", async () => {
    const stagesRes = await clients.rahul.request<PipelineStage[]>("/api/settings/stages");
    const custStage = stagesRes.data?.find((s) => s.scope === "CUSTOMER");
    assert(custStage, "Customer stage missing");

    const convertRes = await clients.rahul.request<LeadConversionResult>(`/api/leads/${leads.rahulLead.id}/convert`, {
      method: "POST",
      body: JSON.stringify({
        gstOrPanRef: "27AAACK9120L1Z1",
        customerStageId: custStage.id,
        portalEnabled: true,
        temporaryPassword: portalPassword,
      }),
    });
    assertEqual(convertRes.status, 201, "Lead conversion failed");
    assert(convertRes.data?.customerId, "Converted customerId missing");
    customerId = convertRes.data.customerId;
    ctx.createdCustomerIds.push(customerId);
    assert(convertRes.data.customerCode.startsWith("TB-C-"), "Expected TB-C-xxx customerCode");

    const [migratedTask, migratedFup, portalUser] = await Promise.all([
      prisma.task.findUnique({ where: { id: ops.linkedTaskId } }),
      prisma.followUp.findUnique({ where: { id: ops.activeFollowUpId } }),
      prisma.user.findUnique({ where: { email: convertRes.data.portalEmail } }),
    ]);

    assertEqual(migratedTask?.entityType, "CUSTOMER", "Task entityType must migrate to CUSTOMER");
    assertEqual(migratedTask?.entityId, customerId, "Task entityId must migrate to new customerId");
    assertEqual(migratedFup?.entityType, "CUSTOMER", "Follow-up entityType must migrate to CUSTOMER");
    assertEqual(migratedFup?.entityId, customerId, "Follow-up entityId must migrate to new customerId");
    assert(portalUser, "Portal user account must be provisioned in User collection");
    ctx.createdUserIds.push(portalUser.id);
  });

  await suite.runStep("05.3 Customer Portal login, strict Privacy Wall & profile validation", async () => {
    const newClient = new RoleHttpClient("ConvertedClient", ctx.baseUrl);
    const loginRes = await newClient.login(leads.rahulLead.email, portalPassword);
    assertEqual(loginRes.status, 200, "Converted Customer login failed");

    const overviewRes = await newClient.request<CustomerPortalOverview>("/api/portal/overview");
    assertEqual(overviewRes.status, 200, "Customer portal overview GET failed");
    assert(overviewRes.data, "Portal overview missing");
    const serialized = JSON.stringify(overviewRes.data);
    assert(!serialized.includes("internalNotesSummary"), "Portal must never leak internalNotesSummary");
    assert(!serialized.includes("leadScore"), "Portal must never leak leadScore");
    assert(
      !serialized.includes(leads.rahulLead.notesSummary),
      "Portal must never leak private internal lead sales notes",
    );

    const badPhoneUpdate = await newClient.request("/api/portal/overview", {
      method: "PATCH",
      body: JSON.stringify({ fullName: `${ctx.runTag} Client`, phone: "Test" }),
    });
    assertEqual(badPhoneUpdate.status, 400, "Portal profile must reject non-numeric phone (400)");

    const goodUpdate = await newClient.request<CustomerPortalOverview>("/api/portal/overview", {
      method: "PATCH",
      body: JSON.stringify({ fullName: `${ctx.runTag} Client Updated`, phone: "+91 98555 66778" }),
    });
    assertEqual(goodUpdate.status, 200, "Portal profile update failed");
    assertEqual(goodUpdate.data?.phone, "+91 98555 66778", "Portal phone update mismatch");

    for (const crmRoute of [
      "/api/leads",
      `/api/leads/${leads.rahulLead.id}`,
      "/api/tasks",
      "/api/follow-ups",
      "/api/calls",
      "/api/customers",
      `/api/activities?entityType=CUSTOMER&entityId=${customerId}`,
    ]) {
      const blocked = await newClient.request(crmRoute);
      assertEqual(blocked.status, 403, `Converted customer must be locked out (403) from ${crmRoute}`);
    }

    const stagesRes = await clients.rahul.request<PipelineStage[]>("/api/settings/stages");
    const nextCustStage = stagesRes.data?.filter((s) => s.scope === "CUSTOMER")[1];
    assert(nextCustStage, "Second customer stage missing");

    const priyaTamper = await clients.priya.request(`/api/customers/${customerId}/stage`, {
      method: "PATCH",
      body: JSON.stringify({ customerStageId: nextCustStage.id, officialMessage: "Unauthorized" }),
    });
    assertEqual(priyaTamper.status, 403, "Priya must get 403 mutating Rahul's customer");

    const officialMsg = `${ctx.runTag} GST TRN verification complete.`;
    const stageUpdate = await clients.rahul.request<Customer>(`/api/customers/${customerId}/stage`, {
      method: "PATCH",
      body: JSON.stringify({ customerStageId: nextCustStage.id, officialMessage: officialMsg }),
    });
    assertEqual(stageUpdate.status, 200, "Customer stage publish failed");

    const custInternalNote = `${ctx.runTag} INTERNAL_CUSTOMER_ONLY_MEMO`;
    const custActRes = await clients.rahul.request<ActivityEntry>("/api/activities", {
      method: "POST",
      body: JSON.stringify({
        entityType: "CUSTOMER",
        entityId: customerId,
        kind: "NOTE",
        title: "Internal Customer Note",
        description: custInternalNote,
      }),
    });
    assertEqual(custActRes.status, 201, "POST /api/activities for CUSTOMER must succeed (201)");

    const refreshedOverview = await newClient.request<CustomerPortalOverview>("/api/portal/overview");
    assertEqual(refreshedOverview.data?.currentStageLabel, nextCustStage.name, "Portal stage not synced");
    assert(
      !JSON.stringify(refreshedOverview.data).includes(custInternalNote),
      "Customer Portal must NEVER leak internal POST /api/activities customer notes",
    );
    assert(
      refreshedOverview.data?.statusUpdates.some((u) => u.message === officialMsg),
      "Official status update missing from Customer Portal",
    );

    const custNotifs = await newClient.request<AppNotification[]>("/api/notifications");
    const portalUpdateNotif = custNotifs.data?.find((n) => n.category === "PORTAL_UPDATE" && n.message === officialMsg);
    assert(portalUpdateNotif, "PORTAL_UPDATE notification missing for Customer");

    // Verify notification isolation + non-destructive admin read + read-all + clear-all lifecycle
    const rahulNotifsBefore = await clients.rahul.request<AppNotification[]>("/api/notifications");
    assert(
      !rahulNotifsBefore.data?.some((n) => n.id === portalUpdateNotif.id),
      "Sales Executive must NOT receive another user's private CUSTOMER notification",
    );

    const adminReadRes = await clients.admin.request(`/api/notifications/${portalUpdateNotif.id}/read`, {
      method: "PATCH",
    });
    assertEqual(adminReadRes.status, 200, "Admin read-mark on notification must succeed");

    const custNotifsAfterAdminRead = await newClient.request<AppNotification[]>("/api/notifications");
    const untouchedForCust = custNotifsAfterAdminRead.data?.find((n) => n.id === portalUpdateNotif.id);
    assertEqual(
      untouchedForCust?.read,
      false,
      "Super Admin marking an item read must NEVER clobber Customer's unread state",
    );

    const custReadAll = await newClient.request("/api/notifications/read-all", { method: "POST" });
    assertEqual(custReadAll.status, 200, "Customer POST /api/notifications/read-all failed");

    const custNotifsRead = await newClient.request<AppNotification[]>("/api/notifications");
    assert(
      (custNotifsRead.data ?? []).every((n) => n.read),
      "All customer notifications must be marked read after /read-all",
    );

    const custClearAll = await newClient.request<{ clearedCount: number }>("/api/notifications?mode=all", {
      method: "DELETE",
    });
    assertEqual(custClearAll.status, 200, "Customer DELETE /api/notifications failed");
    assert((custClearAll.data?.clearedCount ?? 0) >= 2, "Expected clearedCount >= 2 for customer inbox");

    const custNotifsCleared = await newClient.request<AppNotification[]>("/api/notifications");
    assertEqual(custNotifsCleared.data?.length ?? -1, 0, "Customer inbox must be empty after Clear All");

    const rahulNotifsAfter = await clients.rahul.request<AppNotification[]>("/api/notifications");
    assertEqual(
      rahulNotifsAfter.data?.length,
      rahulNotifsBefore.data?.length,
      "Clearing one user's inbox must preserve sibling executives' notifications",
    );

    // Pause portal -> verify Customer immediately locked out (403 ACCOUNT_SUSPENDED / PORTAL_PAUSED)
    const pauseRes = await clients.rahul.request<Customer>(`/api/customers/${customerId}/portal`, {
      method: "PATCH",
    });
    assertEqual(pauseRes.status, 200, "Portal toggle failed");
    assertEqual(pauseRes.data?.portalEnabled, false, "Portal should be paused");

    const pausedCheck = await newClient.request("/api/portal/overview");
    assertEqual(pausedCheck.status, 403, "Paused Customer Portal must return 403");

    // Re-enable cleanly
    await clients.rahul.request(`/api/customers/${customerId}/portal`, { method: "PATCH" });
    const unused: StageChangeLog[] = [];
    assert(Array.isArray(unused), "Keep StageChangeLog type referenced");
  });

  return customerId;
}
