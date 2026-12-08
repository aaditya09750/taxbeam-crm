import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_BRAND_SETTINGS, DEFAULT_PIPELINE_STAGES, ROLE_DEFAULT_PERMISSIONS } from "../constants";
import {
  MOCK_CALLING_CONNECTIONS,
  MOCK_LEAD_SOURCES,
  MOCK_LEAD_SUB_SOURCES,
  MOCK_SAVED_VIEWS,
  MOCK_SERVICE_CATEGORIES,
  MOCK_TAX_SERVICES,
} from "../data";

import { seedRichDataset } from "./seedRichDataset";

const prisma = new PrismaClient();

async function seed() {
  console.log("Seeding Tax Beam CRM MongoDB database...");

  const adminHash = await bcrypt.hash("Admin@123", 12);
  const execHash = await bcrypt.hash("Sales@123", 12);
  const clientHash = await bcrypt.hash("Client@123", 12);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@taxbeam.com" },
    update: {},
    create: {
      name: "Aarav Mehta",
      email: "admin@taxbeam.com",
      phone: "+91 98200 11001",
      passwordHash: adminHash,
      role: "SUPER_ADMIN",
      active: true,
      permissions: [...ROLE_DEFAULT_PERMISSIONS.SUPER_ADMIN],
    },
  });

  const rahulUser = await prisma.user.upsert({
    where: { email: "rahul@taxbeam.com" },
    update: {},
    create: {
      name: "Rahul Sharma",
      email: "rahul@taxbeam.com",
      phone: "+91 98200 22002",
      passwordHash: execHash,
      role: "SALES_EXECUTIVE",
      active: true,
      permissions: [...ROLE_DEFAULT_PERMISSIONS.SALES_EXECUTIVE],
    },
  });

  const priyaUser = await prisma.user.upsert({
    where: { email: "priya@taxbeam.com" },
    update: {},
    create: {
      name: "Priya Nair",
      email: "priya@taxbeam.com",
      phone: "+91 98200 33003",
      passwordHash: execHash,
      role: "SALES_EXECUTIVE",
      active: true,
      permissions: [...ROLE_DEFAULT_PERMISSIONS.SALES_EXECUTIVE],
    },
  });

  await prisma.user.upsert({
    where: { email: "siddharth@taxbeam.com" },
    update: {},
    create: {
      name: "Siddharth Kulkarni",
      email: "siddharth@taxbeam.com",
      phone: "+91 98200 55005",
      passwordHash: execHash,
      role: "SALES_EXECUTIVE",
      active: false,
      permissions: [...ROLE_DEFAULT_PERMISSIONS.SALES_EXECUTIVE],
      revokedReason: "Offboarded sales executive — active pipeline reassigned cleanly.",
      revokedAt: new Date("2026-12-03T16:45:00Z"),
      revokedByName: adminUser.name,
    },
  });

  const clientUser = await prisma.user.upsert({
    where: { email: "kiran@pateltraders.in" },
    update: {},
    create: {
      name: "Kiran Patel",
      email: "kiran@pateltraders.in",
      phone: "+91 98201 44004",
      passwordHash: clientHash,
      role: "CUSTOMER",
      active: true,
      permissions: [...ROLE_DEFAULT_PERMISSIONS.CUSTOMER],
    },
  });

  // Categories & Services
  const categoryIdByMockId = new Map<string, string>();
  for (const cat of MOCK_SERVICE_CATEGORIES) {
    const saved = await prisma.serviceCategory.upsert({
      where: { code: cat.code },
      update: {},
      create: {
        code: cat.code,
        name: cat.name,
        description: cat.description ?? null,
        order: cat.order,
        active: cat.active,
      },
    });
    categoryIdByMockId.set(cat.id, saved.id);
  }

  for (const srv of MOCK_TAX_SERVICES) {
    const parentId = categoryIdByMockId.get(srv.categoryId);
    if (!parentId) continue;
    await prisma.taxService.upsert({
      where: { code: srv.code },
      update: {},
      create: {
        categoryId: parentId,
        code: srv.code,
        name: srv.name,
        defaultFeeInr: srv.defaultFeeInr,
        order: srv.order,
        active: srv.active,
      },
    });
  }

  // Sources & Sub-Sources
  for (const src of MOCK_LEAD_SOURCES) {
    await prisma.leadSource.upsert({
      where: { code: src.code },
      update: {},
      create: {
        code: src.code,
        name: src.name,
        colorHex: src.colorHex,
        active: src.active,
      },
    });
  }

  for (const sub of MOCK_LEAD_SUB_SOURCES) {
    await prisma.leadSubSource.upsert({
      where: { code: sub.code },
      update: {},
      create: {
        sourceCode: sub.sourceCode,
        code: sub.code,
        name: sub.name,
        active: sub.active,
      },
    });
  }

  // Pipeline Stages
  const stageIdBySlug = new Map<string, string>();
  for (const st of DEFAULT_PIPELINE_STAGES) {
    const saved = await prisma.pipelineStage.upsert({
      where: { scope_slug: { scope: st.scope, slug: st.slug } },
      update: {},
      create: {
        scope: st.scope,
        name: st.name,
        slug: st.slug,
        order: st.order,
        colorTone: st.colorTone,
        isDefault: st.isDefault,
        isTerminalWon: Boolean(st.isTerminalWon),
        isTerminalLost: Boolean(st.isTerminalLost),
        notifyOnEntry: st.notifyOnEntry,
      },
    });
    stageIdBySlug.set(`${st.scope}:${st.slug}`, saved.id);
  }

  // Calling Connections & Brand Settings
  for (const conn of MOCK_CALLING_CONNECTIONS) {
    await prisma.callingConnection.upsert({
      where: { provider: conn.provider },
      update: {},
      create: {
        provider: conn.provider,
        label: conn.label,
        connected: conn.connected,
        accountEmail: conn.accountEmail,
        extensionNumber: conn.extensionNumber,
        syncedCallsCount: conn.syncedCallsCount,
        lastSyncedAt: conn.lastSyncedAt ? new Date(conn.lastSyncedAt) : null,
      },
    });
  }

  await prisma.brandSettings.upsert({
    where: { key: "default" },
    update: {},
    create: {
      key: "default",
      companyName: DEFAULT_BRAND_SETTINGS.companyName,
      portalSubtitle: DEFAULT_BRAND_SETTINGS.portalSubtitle,
      customDomain: DEFAULT_BRAND_SETTINGS.customDomain,
      logoUrl: DEFAULT_BRAND_SETTINGS.logoUrl,
      primaryAccentHex: DEFAULT_BRAND_SETTINGS.primaryAccentHex,
      pwaEnabled: DEFAULT_BRAND_SETTINGS.pwaEnabled,
    },
  });

  // Saved Views
  const existingViews = await prisma.savedLeadView.count();
  if (existingViews === 0) {
    for (const view of MOCK_SAVED_VIEWS) {
      await prisma.savedLeadView.create({
        data: {
          name: view.name,
          quickFilter: view.quickFilter,
          stageFilter:
            view.stageFilter === "stg-lead-proposal"
              ? (stageIdBySlug.get("LEAD:proposal-sent") ?? "all")
              : view.stageFilter,
          sourceFilter: view.sourceFilter,
          temperatureFilter: view.temperatureFilter,
        },
      });
    }
  }

  // Initial Leads (idempotent via leadCode)
  const lead1 = await prisma.lead.upsert({
    where: { leadCode: "TB-L-101" },
    update: {},
    create: {
      leadCode: "TB-L-101",
      fullName: "Rohan Kulkarni",
      businessName: "Kulkarni Logistics LLP",
      email: "rohan@kulkarnilogistics.in",
      phone: "+91 98111 45210",
      serviceCategory: "GST Registration & Filing",
      source: "WEBSITE",
      subSource: "GST Calculator Form",
      priority: "HIGH",
      temperature: "HOT",
      leadScore: 89,
      tags: ["Multi-State GST", "Retainer"],
      city: "Pune",
      state: "Maharashtra",
      gstOrPanRef: "27AAACK9120L1Z1",
      expectedOnboardingDate: new Date("2026-12-15T10:00:00Z"),
      stageId: stageIdBySlug.get("LEAD:proposal-sent") ?? stageIdBySlug.get("LEAD:new-lead")!,
      assignedToId: rahulUser.id,
      assignedToName: rahulUser.name,
      estimatedValueInr: 45000,
      notesSummary: "Needs multi-state GST + monthly compliance starting this quarter.",
      lastCallAt: new Date("2026-12-06T11:20:00Z"),
      nextFollowUpAt: new Date(Date.now() + 86400000),
    },
  });

  await prisma.lead.upsert({
    where: { leadCode: "TB-L-102" },
    update: {},
    create: {
      leadCode: "TB-L-102",
      fullName: "Sneha Deshmukh",
      businessName: "FreshCart Retail Pvt Ltd",
      email: "sneha@freshcartretail.com",
      phone: "+91 98450 88219",
      serviceCategory: "Company Incorporation",
      source: "PARTNER",
      subSource: "Pune CA Referral Desk",
      priority: "HIGH",
      temperature: "HOT",
      leadScore: 84,
      tags: ["Pvt Ltd Incorporation", "Startup"],
      city: "Bengaluru",
      state: "Karnataka",
      stageId: stageIdBySlug.get("LEAD:qualified")!,
      assignedToId: rahulUser.id,
      assignedToName: rahulUser.name,
      estimatedValueInr: 25000,
      notesSummary: "MCA DIN/DSC incorporation package requested with GST registration.",
    },
  });

  await prisma.lead.upsert({
    where: { leadCode: "TB-L-103" },
    update: {},
    create: {
      leadCode: "TB-L-103",
      fullName: "Vikram Malhotra",
      businessName: "Apex Precision Tools",
      email: "vikram@apexprecision.co.in",
      phone: "+91 99100 31420",
      serviceCategory: "ITR & Corporate Tax Advisory",
      source: "COLD_CALL",
      priority: "MEDIUM",
      temperature: "WARM",
      leadScore: 63,
      tags: ["Tax Audit"],
      city: "Gurugram",
      state: "Haryana",
      stageId: stageIdBySlug.get("LEAD:contacted")!,
      assignedToId: priyaUser.id,
      assignedToName: priyaUser.name,
      estimatedValueInr: 45000,
      notesSummary: "Asked for fee brochure and FY tax audit checklist.",
    },
  });

  await prisma.lead.upsert({
    where: { leadCode: "TB-L-105" },
    update: {},
    create: {
      leadCode: "TB-L-105",
      fullName: "Nikhil Bansal",
      businessName: "Bansal BuildTech LLP",
      email: "nikhil@bansalbuildtech.in",
      phone: "+91 98991 77410",
      serviceCategory: "TDS & Payroll Compliance",
      source: "WEBSITE",
      subSource: "Incorporation Callback Form",
      priority: "HIGH",
      temperature: "HOT",
      leadScore: 76,
      tags: ["Unassigned Inquiry", "TDS Retainer"],
      city: "Noida",
      state: "Uttar Pradesh",
      stageId: stageIdBySlug.get("LEAD:new-lead")!,
      assignedToId: null,
      assignedToName: null,
      estimatedValueInr: 22000,
      notesSummary: "Inbound lead awaiting first sales executive assignment.",
    },
  });

  // Demo Customer + Live Portal Updates
  const custStageDocs =
    stageIdBySlug.get("CUSTOMER:documents-collected") ?? stageIdBySlug.get("CUSTOMER:onboarding-started")!;
  const customer1 = await prisma.customer.upsert({
    where: { customerCode: "TB-C-041" },
    update: {},
    create: {
      customerCode: "TB-C-041",
      fullName: "Kiran Patel",
      businessName: "Patel Agro Traders",
      email: "kiran@pateltraders.in",
      phone: "+91 98201 44004",
      gstOrPanRef: "24AAECP4120K1Z8",
      serviceCategory: "GST Registration & Filing",
      customerStageId: custStageDocs,
      assignedToId: rahulUser.id,
      assignedToName: rahulUser.name,
      userId: clientUser.id,
      portalEnabled: true,
      internalNotesSummary: "Verified PAN & rental deed; waiting signed NOC.",
    },
  });

  const existingUpdates = await prisma.portalUpdate.count({ where: { customerId: customer1.id } });
  if (existingUpdates === 0) {
    await prisma.portalUpdate.createMany({
      data: [
        {
          customerId: customer1.id,
          title: "GST Application Documents Verified",
          message: "Your PAN, incorporation deed, and bank proof were verified. Filing TRN generated cleanly.",
          stageLabel: "Documents Collected",
          createdByName: rahulUser.name,
        },
        {
          customerId: customer1.id,
          title: "Welcome to Tax Beam Client Portal",
          message: "Your engagement onboarding has started. Track real-time compliance progress here.",
          stageLabel: "Onboarding Started",
          createdByName: adminUser.name,
        },
      ],
    });
  }

  // Initial Calls, Tasks, Follow-Ups, Notifications
  const callCount = await prisma.callLog.count();
  if (callCount === 0) {
    await prisma.callLog.createMany({
      data: [
        {
          provider: "ZOOM_PHONE",
          entityType: "LEAD",
          entityId: lead1.id,
          entityName: lead1.fullName,
          phoneNumber: lead1.phone,
          executiveId: rahulUser.id,
          executiveName: rahulUser.name,
          status: "COMPLETED",
          outcome: "INTERESTED",
          durationSeconds: 318,
          notes: "Discussed multi-state GST compliance pricing and timeline.",
        },
        {
          provider: "RINGCENTRAL",
          entityType: "LEAD",
          entityId: null,
          entityName: "Unknown Inbound Caller",
          phoneNumber: "+91 98230 77889",
          executiveId: adminUser.id,
          executiveName: "Unassigned Helpline",
          status: "MISSED",
          outcome: "NO_ANSWER",
          durationSeconds: 0,
          notes: "Inbound helpline inquiry — convert to lead and assign callback.",
          isOrphan: true,
        },
      ],
    });
  }

  const taskCount = await prisma.task.count();
  if (taskCount === 0) {
    await prisma.task.createMany({
      data: [
        {
          title: "Prepare Multi-State GST Fee Proposal",
          description: "Share customized GST compliance breakdown before evening follow-up.",
          priority: "HIGH",
          status: "PENDING",
          dueDate: new Date(Date.now() + 86400000),
          entityType: "LEAD",
          entityId: lead1.id,
          entityName: lead1.fullName,
          assignedToId: rahulUser.id,
          assignedToName: rahulUser.name,
          createdByName: adminUser.name,
        },
      ],
    });
  }

  const fupCount = await prisma.followUp.count();
  if (fupCount === 0) {
    await prisma.followUp.createMany({
      data: [
        {
          entityType: "LEAD",
          entityId: lead1.id,
          entityName: lead1.fullName,
          phoneNumber: lead1.phone,
          scheduledAt: new Date(Date.now() + 4 * 3600000),
          status: "UPCOMING",
          remarks: "Confirm proposal review & collect director Aadhaar/PAN.",
          assignedToId: rahulUser.id,
          assignedToName: rahulUser.name,
          channelHint: "CALL",
        },
      ],
    });
  }

  const notifCount = await prisma.notification.count();
  if (notifCount === 0) {
    await prisma.notification.createMany({
      data: [
        {
          recipientRole: "CUSTOMER",
          recipientUserId: clientUser.id,
          category: "PORTAL_UPDATE",
          title: "Documents Collected Verified",
          message: "Your GST registration documents are verified and queued for filing.",
          entityType: "CUSTOMER",
          entityId: customer1.id,
        },
        {
          recipientRole: "SALES_EXECUTIVE",
          recipientUserId: rahulUser.id,
          category: "LEAD_ASSIGNED",
          title: "New Hot Lead Assigned",
          message: "Rohan Kulkarni (Kulkarni Logistics LLP) assigned for GST onboarding.",
          entityType: "LEAD",
          entityId: lead1.id,
        },
      ],
    });
  }

  await seedRichDataset(prisma, {
    adminUser,
    rahulUser,
    priyaUser,
    clientUser,
    lead1Id: lead1.id,
    stageIdBySlug,
    adminHash,
    execHash,
    clientHash,
  });

  console.log("Seed completed cleanly (50+ dynamic records across all modules).");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
