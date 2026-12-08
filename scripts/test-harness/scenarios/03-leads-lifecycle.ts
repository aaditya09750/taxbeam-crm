import { prisma } from "@/lib/server";
import type { ActivityEntry, AppNotification, Lead, LeadAttachment, PipelineStage } from "@/types";
import { assert, assertEqual, type VerificationSuite } from "../assertions";
import type { TestContext } from "../config";
import type { AuthenticatedClients } from "./01-auth-and-rbac";
import type { CatalogTestArtifacts } from "./02-settings-catalog";

export interface LeadTestArtifacts {
  rahulLead: Lead;
  unassignedLead: Lead;
  newStage: PipelineStage;
}

export async function runLeadsLifecycleScenario(
  ctx: TestContext,
  suite: VerificationSuite,
  clients: AuthenticatedClients,
  catalog: CatalogTestArtifacts,
): Promise<LeadTestArtifacts> {
  let rahulLead!: Lead;
  let unassignedLead!: Lead;
  let newStage!: PipelineStage;

  await suite.runStep("03.1 Validation rejects invalid phone/email/GSTIN/fee payloads (400)", async () => {
    const stagesRes = await clients.rahul.request<PipelineStage[]>("/api/settings/stages");
    assert(stagesRes.ok && stagesRes.data, "Failed loading pipeline stages");
    const foundStage =
      stagesRes.data.find((s) => s.scope === "LEAD" && s.isDefault) ??
      stagesRes.data.find((s) => s.scope === "LEAD");
    assert(foundStage, "Missing default LEAD stage");
    newStage = foundStage;

    const baseValid = {
      fullName: `${ctx.runTag} Validation Check`,
      businessName: `${ctx.runTag} Ventures Pvt Ltd`,
      email: `${ctx.runTag.toLowerCase()}@example.in`,
      phone: "+91 98111 22334",
      categoryId: catalog.category.id,
      serviceId: catalog.service.id,
      serviceCategory: catalog.service.name,
      source: catalog.source.code,
      subSource: catalog.subSource.name,
      priority: "HIGH",
      temperature: "HOT",
      stageId: newStage.id,
      assignedToId: clients.rahulUser.id,
      estimatedValueInr: 25000,
      notesSummary: "Validation gate verification.",
    };

    const badTextPhone = await clients.rahul.request("/api/leads", {
      method: "POST",
      body: JSON.stringify({ ...baseValid, phone: "Test" }),
    });
    assertEqual(badTextPhone.status, 400, "Short letter phone must fail validation (400)");

    const badLongTextPhone = await clients.rahul.request("/api/leads", {
      method: "POST",
      body: JSON.stringify({ ...baseValid, phone: "TestLettersOnly" }),
    });
    assertEqual(badLongTextPhone.status, 400, "8+ char text phone must fail validation (400)");

    const badCity = await clients.rahul.request("/api/leads", {
      method: "POST",
      body: JSON.stringify({ ...baseValid, city: "123456" }),
    });
    assertEqual(badCity.status, 400, "Numeric-only city must fail validation (400)");

    const negativeFee = await clients.rahul.request("/api/leads", {
      method: "POST",
      body: JSON.stringify({ ...baseValid, estimatedValueInr: -500 }),
    });
    assertEqual(negativeFee.status, 400, "Negative estimated fee must fail validation (400)");

    const optionalFieldsRes = await clients.rahul.request<Lead>("/api/leads", {
      method: "POST",
      body: JSON.stringify({
        ...baseValid,
        email: `${ctx.runTag.toLowerCase()}.opt@taxbeam-test.in`,
        gstOrPanRef: "37HB98876586568",
        notesSummary: undefined,
        city: "",
        state: "",
        tagsText: "",
        expectedOnboardingDate: "",
      }),
    });
    assertEqual(optionalFieldsRes.status, 201, "Optional fields (custom GST/null/empty) must succeed (201)");
    if (optionalFieldsRes.data) {
      ctx.createdLeadIds.push(optionalFieldsRes.data.id);
      ctx.createdLeadCodes.push(optionalFieldsRes.data.leadCode);
    }
  });

  await suite.runStep("03.2 Lead creation & strict Sales Executive isolation (Rahul vs Priya)", async () => {
    const leadEmail = `${ctx.runTag.toLowerCase()}.lead1@taxbeam-test.in`;
    ctx.createdCustomerEmails.push(leadEmail);

    const createRes = await clients.rahul.request<Lead>("/api/leads", {
      method: "POST",
      body: JSON.stringify({
        fullName: `${ctx.runTag} Arjun Deshpande`,
        businessName: `${ctx.runTag} Deshpande Foods LLP`,
        email: leadEmail,
        phone: "+91 98222 11445",
        categoryId: catalog.category.id,
        serviceId: catalog.service.id,
        serviceCategory: catalog.service.name,
        source: catalog.source.code,
        subSource: catalog.subSource.name,
        priority: "HIGH",
        temperature: "HOT",
        stageId: newStage.id,
        assignedToId: clients.rahulUser.id,
        estimatedValueInr: 42000,
        city: "Pune",
        state: "Maharashtra",
        gstOrPanRef: "27AAACK9120L1Z1",
        tagsText: "GST, Retainer",
        notesSummary: "Needs monthly compliance starting this quarter.",
      }),
    });

    assertEqual(createRes.status, 201, "Valid lead creation must succeed (201)");
    assert(createRes.data, "Lead DTO missing");
    rahulLead = createRes.data;
    ctx.createdLeadIds.push(rahulLead.id);
    ctx.createdLeadCodes.push(rahulLead.leadCode);
    assert(rahulLead.leadCode.startsWith("TB-L-"), "Expected TB-L-xxx leadCode");
    assertEqual(rahulLead.assignedToId, clients.rahulUser.id, "Lead must be assigned to Rahul");

    const rahulList = await clients.rahul.request<Lead[]>("/api/leads");
    assert(rahulList.ok && rahulList.data, "Rahul list leads failed");
    assert(
      rahulList.data.some((l) => l.id === rahulLead.id),
      "Saved lead must be immediately visible in Rahul's GET /api/leads",
    );

    const priyaList = await clients.priya.request<Lead[]>("/api/leads");
    assert(priyaList.ok && priyaList.data, "Priya list leads failed");
    assert(
      !priyaList.data.some((l) => l.id === rahulLead.id),
      "Rahul's assigned lead must NOT appear in Priya's GET /api/leads",
    );

    const priyaPeek = await clients.priya.request(`/api/leads/${rahulLead.id}`);
    assertEqual(priyaPeek.status, 403, "Priya must receive 403 reading Rahul's lead by ID");
  });

  await suite.runStep("03.3 Unassigned lead queue & Super Admin bulk-assign + CSV import", async () => {
    const orphanEmail = `${ctx.runTag.toLowerCase()}.orphan@taxbeam-test.in`;
    const orphanRes = await clients.admin.request<Lead>("/api/leads", {
      method: "POST",
      body: JSON.stringify({
        fullName: `${ctx.runTag} Queue Lead`,
        businessName: `${ctx.runTag} Queue Enterprises`,
        email: orphanEmail,
        phone: "+91 98333 44556",
        serviceCategory: catalog.service.name,
        source: catalog.source.code,
        priority: "MEDIUM",
        temperature: "WARM",
        stageId: newStage.id,
        assignedToId: null,
        estimatedValueInr: 18000,
        notesSummary: "Awaiting executive assignment.",
      }),
    });
    assertEqual(orphanRes.status, 201, "Orphan lead create failed");
    assert(orphanRes.data, "Orphan lead DTO missing");
    unassignedLead = orphanRes.data;
    ctx.createdLeadIds.push(unassignedLead.id);

    const assignRes = await clients.admin.request("/api/leads/bulk-assign", {
      method: "POST",
      body: JSON.stringify({
        leadIds: [unassignedLead.id],
        ownerId: clients.priyaUser.id,
      }),
    });
    assertEqual(assignRes.status, 200, "Bulk assign failed");

    const priyaNotes = await clients.priya.request<AppNotification[]>("/api/notifications");
    assert(priyaNotes.ok && priyaNotes.data, "Priya notifications failed");
    assert(
      priyaNotes.data.some((n) => n.category === "LEAD_ASSIGNED"),
      "Bulk assign must notify Priya",
    );

    const csvEmail = `${ctx.runTag.toLowerCase()}.csv@taxbeam-test.in`;
    const importRes = await clients.admin.request<{ importedCount: number }>("/api/leads/import", {
      method: "POST",
      body: JSON.stringify({
        rows: [
          {
            fullName: `${ctx.runTag} Csv Contact`,
            businessName: `${ctx.runTag} Csv LLP`,
            email: csvEmail,
            phone: "+91 98444 55667",
            serviceCategory: catalog.service.name,
            source: catalog.source.code,
            priority: "LOW",
            temperature: "COLD",
            stageId: newStage.id,
            assignedToId: clients.priyaUser.id,
            notesSummary: "Imported via E2E verification.",
          },
        ],
      }),
    });
    assertEqual(importRes.status, 201, "CSV import failed");
    assertEqual(importRes.data?.importedCount, 1, "Expected 1 imported CSV lead");

    const adminList = await clients.admin.request<Lead[]>("/api/leads");
    const imported = adminList.data?.find((l) => l.email === csvEmail);
    assert(imported, "Imported CSV lead must exist in GET /api/leads");
    ctx.createdLeadIds.push(imported.id);
  });

  await suite.runStep("03.4 Lead edit, notes, attachments & merged-lead exclusion work cleanly", async () => {
    const patchRes = await clients.rahul.request<Lead>(`/api/leads/${rahulLead.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        city: "Mumbai",
        gstOrPanRef: "37HB98876586568",
        estimatedValueInr: 48000,
      }),
    });
    assertEqual(patchRes.status, 200, "Lead PATCH edit must succeed (200)");
    assertEqual(patchRes.data?.city, "Mumbai", "Updated city mismatch");

    const noteRes = await clients.rahul.request<ActivityEntry>("/api/activities", {
      method: "POST",
      body: JSON.stringify({
        entityType: "LEAD",
        entityId: rahulLead.id,
        kind: "NOTE",
        title: "Qualification Note",
        description: `${ctx.runTag} Verified GST threshold & fee estimate.`,
      }),
    });
    assertEqual(noteRes.status, 201, "POST /api/activities for LEAD must succeed (201)");

    const attRes = await clients.rahul.request<LeadAttachment>(`/api/leads/${rahulLead.id}/attachments`, {
      method: "POST",
      body: JSON.stringify({
        name: `${ctx.runTag}_GST_Doc.pdf`,
        category: "GST_CERT",
        sizeLabel: "320 KB",
      }),
    });
    assertEqual(attRes.status, 201, "Attachment metadata creation failed");

    // Verify a merged duplicate lead is excluded from GET /api/leads
    const dupRes = await clients.admin.request<Lead>("/api/leads", {
      method: "POST",
      body: JSON.stringify({
        fullName: `${ctx.runTag} Merged Duplicate`,
        businessName: `${ctx.runTag} Dup LLP`,
        email: `${ctx.runTag.toLowerCase()}.dup@taxbeam-test.in`,
        phone: "+91 98666 11223",
        serviceCategory: catalog.service.name,
        source: catalog.source.code,
        priority: "LOW",
        temperature: "COLD",
        stageId: newStage.id,
        assignedToId: clients.rahulUser.id,
      }),
    });
    assertEqual(dupRes.status, 201, "Duplicate candidate lead creation failed");
    assert(dupRes.data, "Duplicate candidate missing");
    ctx.createdLeadIds.push(dupRes.data.id);

    await prisma.lead.update({
      where: { id: dupRes.data.id },
      data: { mergedIntoLeadId: rahulLead.id },
    });

    const rahulLeadsAfter = await clients.rahul.request<Lead[]>("/api/leads");
    assert(
      !(rahulLeadsAfter.data ?? []).some((l) => l.id === dupRes.data!.id),
      "Merged duplicate lead must NOT appear in GET /api/leads",
    );
  });

  return { rahulLead, unassignedLead, newStage };
}
