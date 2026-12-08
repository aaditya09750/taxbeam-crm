import { prisma } from "@/lib/server";
import type { ActivityEntry, AppNotification, CallLog, FollowUpItem, Lead, TaskItem } from "@/types";
import { assert, assertEqual, type VerificationSuite } from "../assertions";
import type { TestContext } from "../config";
import type { AuthenticatedClients } from "./01-auth-and-rbac";
import type { CatalogTestArtifacts } from "./02-settings-catalog";
import type { LeadTestArtifacts } from "./03-leads-lifecycle";

export interface OperationsTestArtifacts {
  linkedTaskId: string;
  activeFollowUpId: string;
}

export async function runCallsTasksFollowUpsScenario(
  ctx: TestContext,
  suite: VerificationSuite,
  clients: AuthenticatedClients,
  catalog: CatalogTestArtifacts,
  leads: LeadTestArtifacts,
): Promise<OperationsTestArtifacts> {
  let linkedTaskId = "";
  let chainedFollowUpId = "";

  await suite.runStep("04.1 Call log updates Lead lastCallAt & enforces owner scope on edit", async () => {
    const callRes = await clients.rahul.request<CallLog>("/api/calls", {
      method: "POST",
      body: JSON.stringify({
        provider: "ZOOM_PHONE",
        entityType: "LEAD",
        entityId: leads.rahulLead.id,
        entityName: leads.rahulLead.fullName,
        phoneNumber: leads.rahulLead.phone,
        status: "COMPLETED",
        outcome: "INTERESTED",
        durationSeconds: 185,
        notes: `${ctx.runTag} Discussed GST audit scope.`,
      }),
    });
    assertEqual(callRes.status, 201, "Call log creation failed");
    assert(callRes.data, "Call DTO missing");
    ctx.createdCallIds.push(callRes.data.id);

    const updatedCallRes = await clients.rahul.request<CallLog>(`/api/calls/${callRes.data.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        outcome: "CALLBACK_REQUESTED",
        notes: `${ctx.runTag} Updated callback notes.`,
      }),
    });
    assertEqual(updatedCallRes.status, 200, "Owner must be able to update call notes");

    const priyaEditCall = await clients.priya.request(`/api/calls/${callRes.data.id}`, {
      method: "PATCH",
      body: JSON.stringify({ outcome: "RESOLVED", notes: "Hijacked edit" }),
    });
    assertEqual(priyaEditCall.status, 403, "Priya must be blocked (403) from editing Rahul's call log");

    const leadRow = await prisma.lead.findUnique({ where: { id: leads.rahulLead.id } });
    assert(leadRow?.lastCallAt, "Lead lastCallAt must be stamped in MongoDB after call log");
  });

  await suite.runStep("04.2 Orphan inbound call converts to Lead safely & notifies assignee", async () => {
    const orphanRes = await clients.admin.request<CallLog>("/api/calls", {
      method: "POST",
      body: JSON.stringify({
        provider: "RINGCENTRAL",
        entityType: "LEAD",
        entityId: "",
        entityName: `${ctx.runTag} Unknown Caller`,
        phoneNumber: "+91 98777 66554",
        status: "MISSED",
        outcome: "NO_ANSWER",
        durationSeconds: 0,
        notes: `${ctx.runTag} Missed helpline ring.`,
      }),
    });
    assertEqual(orphanRes.status, 201, "Orphan call creation failed");
    assert(orphanRes.data && orphanRes.data.isOrphan, "Orphan call flag expected true");
    ctx.createdCallIds.push(orphanRes.data.id);

    const convertRes = await clients.admin.request<Lead>(
      `/api/calls/${orphanRes.data.id}/convert-orphan`,
      {
        method: "POST",
        body: JSON.stringify({
          fullName: `${ctx.runTag} Converted Caller`,
          businessName: `${ctx.runTag} Caller Works`,
          email: `${ctx.runTag.toLowerCase()}.caller@taxbeam-test.in`,
          serviceCategory: catalog.service.name,
          assignedToId: clients.rahulUser.id,
        }),
      },
    );
    assertEqual(convertRes.status, 201, "Orphan call conversion failed");
    assert(convertRes.data, "Converted orphan lead missing");
    ctx.createdLeadIds.push(convertRes.data.id);
    assert(convertRes.data.leadCode.startsWith("TB-L-"), "Orphan lead needs valid TB-L- code");

    const callAfter = await prisma.callLog.findUnique({ where: { id: orphanRes.data.id } });
    assertEqual(callAfter?.isOrphan, false, "Converted call must clear isOrphan");
    assertEqual(callAfter?.entityId, convertRes.data.id, "Converted call must link new leadId");
  });

  await suite.runStep("04.3 Task assignment fires Notification + Activity & updates status", async () => {
    const futureDue = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const taskRes = await clients.admin.request<TaskItem>("/api/tasks", {
      method: "POST",
      body: JSON.stringify({
        title: `${ctx.runTag} Prepare GST Fee Sheet`,
        description: "Send detailed proposal to prospect.",
        priority: "HIGH",
        dueDate: futureDue,
        entityType: "LEAD",
        entityId: leads.rahulLead.id,
        entityName: leads.rahulLead.fullName,
        assignedToId: clients.rahulUser.id,
      }),
    });
    assertEqual(taskRes.status, 201, "Task creation failed");
    assert(taskRes.data, "Task DTO missing");
    linkedTaskId = taskRes.data.id;
    ctx.createdTaskIds.push(linkedTaskId);

    const notifs = await clients.rahul.request<AppNotification[]>("/api/notifications");
    assert(
      notifs.data?.some((n) => n.category === "TASK_DUE" && n.title.includes(ctx.runTag)),
      "Assigning task to Rahul must generate TASK_DUE notification",
    );

    const priyaTamper = await clients.priya.request(`/api/tasks/${linkedTaskId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "COMPLETED" }),
    });
    assertEqual(priyaTamper.status, 403, "Priya cannot complete Rahul's task (403)");

    const completeTask = await clients.rahul.request<TaskItem>(`/api/tasks/${linkedTaskId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "IN_PROGRESS" }),
    });
    assertEqual(completeTask.status, 200, "Rahul task status transition failed");
    assertEqual(completeTask.data?.status, "IN_PROGRESS", "Task status mismatch");
  });

  await suite.runStep("04.4 Follow-Ups schedule, RBAC scope, reschedule, chain & sync nextFollowUpAt", async () => {
    const slot1 = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
    const slot2 = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString();
    const slot3 = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();

    const fupRes = await clients.rahul.request<FollowUpItem>("/api/follow-ups", {
      method: "POST",
      body: JSON.stringify({
        entityType: "LEAD",
        entityId: leads.rahulLead.id,
        entityName: leads.rahulLead.fullName,
        phoneNumber: leads.rahulLead.phone,
        scheduledAt: slot1,
        remarks: `${ctx.runTag} Initial consultation call`,
        assignedToId: clients.rahulUser.id,
        channelHint: "CALL",
      }),
    });
    assertEqual(fupRes.status, 201, "Follow-up creation failed");
    assert(fupRes.data, "Follow-up DTO missing");
    ctx.createdFollowUpIds.push(fupRes.data.id);

    const priyaComplete = await clients.priya.request(`/api/follow-ups/${fupRes.data.id}/complete`, {
      method: "POST",
      body: JSON.stringify({ outcomeNote: "Unauthorized complete attempt" }),
    });
    assertEqual(priyaComplete.status, 403, "Priya must be blocked (403) from completing Rahul's follow-up");

    const resched = await clients.rahul.request<FollowUpItem>(
      `/api/follow-ups/${fupRes.data.id}/reschedule`,
      {
        method: "PATCH",
        body: JSON.stringify({ nextScheduledAt: slot2 }),
      },
    );
    assertEqual(resched.status, 200, "Follow-up reschedule failed");

    const completeChained = await clients.rahul.request(`/api/follow-ups/${fupRes.data.id}/complete`, {
      method: "POST",
      body: JSON.stringify({
        outcomeNote: `${ctx.runTag} Spoke cleanly, requested docs`,
        nextScheduledAt: slot3,
        nextRemarks: `${ctx.runTag} Chained callback`,
      }),
    });
    assertEqual(completeChained.status, 200, "Follow-up chained completion failed");

    const listFups = await clients.rahul.request<FollowUpItem[]>("/api/follow-ups");
    const chainedItem = listFups.data?.find(
      (f) => f.entityId === leads.rahulLead.id && f.remarks === `${ctx.runTag} Chained callback`,
    );
    assert(chainedItem, "Chained follow-up must exist in GET /api/follow-ups");
    chainedFollowUpId = chainedItem.id;
    ctx.createdFollowUpIds.push(chainedFollowUpId);

    const editFup = await clients.rahul.request<FollowUpItem>(`/api/follow-ups/${chainedFollowUpId}`, {
      method: "PATCH",
      body: JSON.stringify({ remarks: `${ctx.runTag} Chained edited`, channelHint: "MEETING" }),
    });
    assertEqual(editFup.status, 200, "Follow-up PATCH edit failed");
    assertEqual(editFup.data?.channelHint, "MEETING", "Follow-up channel update not persisted");

    const leadSynced = await prisma.lead.findUnique({ where: { id: leads.rahulLead.id } });
    assert(leadSynced?.nextFollowUpAt, "Lead nextFollowUpAt must remain synced to active chained slot");

    const actRes = await clients.rahul.request<ActivityEntry[]>(
      `/api/activities?entityType=LEAD&entityId=${leads.rahulLead.id}`,
    );
    assert(
      actRes.data?.some((a) => a.title === "Follow-Up Rescheduled"),
      "Reschedule must write ActivityEntry",
    );

    // Also verify Rahul cannot schedule for Priya's lead once assigned to Priya (403)
    const crossExecFup = await clients.rahul.request<FollowUpItem>("/api/follow-ups", {
      method: "POST",
      body: JSON.stringify({
        entityType: "LEAD",
        entityId: leads.unassignedLead.id,
        entityName: leads.unassignedLead.fullName,
        phoneNumber: leads.unassignedLead.phone,
        scheduledAt: slot1,
        remarks: `${ctx.runTag} Cross exec block check`,
        assignedToId: clients.priyaUser.id,
        channelHint: "EMAIL",
      }),
    });
    assertEqual(crossExecFup.status, 403, "Rahul cannot schedule follow-up on Priya's assigned lead");

    // Verify DELETE /api/follow-ups/[id] succeeds and keeps nextFollowUpAt synced cleanly
    const tempDelFup = await clients.rahul.request<FollowUpItem>("/api/follow-ups", {
      method: "POST",
      body: JSON.stringify({
        entityType: "LEAD",
        entityId: leads.rahulLead.id,
        entityName: leads.rahulLead.fullName,
        phoneNumber: leads.rahulLead.phone,
        scheduledAt: slot2,
        remarks: `${ctx.runTag} Temp delete test`,
        assignedToId: clients.rahulUser.id,
        channelHint: "CALL",
      }),
    });
    assertEqual(tempDelFup.status, 201, "Temp follow-up creation for delete test failed");
    assert(tempDelFup.data, "Temp follow-up DTO missing");

    const delRes = await clients.rahul.request(`/api/follow-ups/${tempDelFup.data.id}`, {
      method: "DELETE",
    });
    assertEqual(delRes.status, 200, "DELETE /api/follow-ups/[id] must succeed (200)");

    const leadAfterDel = await prisma.lead.findUnique({ where: { id: leads.rahulLead.id } });
    assert(leadAfterDel?.nextFollowUpAt, "Lead nextFollowUpAt must remain synced to remaining chained slot after delete");
  });

  await suite.runStep("04.5 Overdue SLA cron (/api/cron/reminders) marks overdue & deduplicates alerts", async () => {
    const pastIso = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const overdueTaskRes = await clients.rahul.request<TaskItem>("/api/tasks", {
      method: "POST",
      body: JSON.stringify({
        title: `${ctx.runTag} Overdue Cron Task`,
        description: "Verify cron escalation.",
        priority: "HIGH",
        dueDate: pastIso,
        entityType: "LEAD",
        entityId: leads.rahulLead.id,
        entityName: leads.rahulLead.fullName,
        assignedToId: clients.rahulUser.id,
      }),
    });
    assertEqual(overdueTaskRes.status, 201, "Overdue test task creation failed");
    assert(overdueTaskRes.data, "Overdue task DTO missing");
    ctx.createdTaskIds.push(overdueTaskRes.data.id);

    const overdueFupRes = await clients.rahul.request<FollowUpItem>("/api/follow-ups", {
      method: "POST",
      body: JSON.stringify({
        entityType: "LEAD",
        entityId: leads.rahulLead.id,
        entityName: leads.rahulLead.fullName,
        phoneNumber: leads.rahulLead.phone,
        scheduledAt: pastIso,
        remarks: `${ctx.runTag} Overdue callback`,
        assignedToId: clients.rahulUser.id,
        channelHint: "CALL",
      }),
    });
    assertEqual(overdueFupRes.status, 201, "Overdue follow-up creation failed");
    assert(overdueFupRes.data, "Overdue follow-up DTO missing");
    ctx.createdFollowUpIds.push(overdueFupRes.data.id);

    const syncRes = await clients.admin.request<{
      overdueTasksMarked: number;
      overdueFollowUpsMarked: number;
      notificationsCreated: number;
    }>("/api/cron/reminders", { method: "POST" });
    assertEqual(syncRes.status, 200, "Admin cron sync failed");
    assert((syncRes.data?.notificationsCreated ?? 0) >= 2, "Expected overdue notifications created");

    if (ctx.cronSecret) {
      const cronRes = await fetch(`${ctx.baseUrl}/api/cron/reminders`, {
        method: "POST",
        headers: { "x-cron-secret": ctx.cronSecret },
      });
      assertEqual(cronRes.status, 200, "CRON_SECRET header sync must succeed (200)");
      const cronJson = (await cronRes.json()) as { data?: { notificationsCreated?: number } };
      assertEqual(cronJson.data?.notificationsCreated, 0, "Immediate re-run must deduplicate reminders");
    }

    // Complete overdue follow-up cleanly so lead nextFollowUpAt stays synced
    await clients.rahul.request(`/api/follow-ups/${overdueFupRes.data.id}/complete`, {
      method: "POST",
      body: JSON.stringify({ outcomeNote: "Cleared during verification." }),
    });
  });

  return { linkedTaskId, activeFollowUpId: chainedFollowUpId };
}
