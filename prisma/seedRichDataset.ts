import type { PrismaClient } from "@prisma/client";
import { ROLE_DEFAULT_PERMISSIONS } from "../constants";
import { calculateLeadScore } from "../lib/leadScoring";

interface RichSeedBaseContext {
  adminUser: { id: string; name: string };
  rahulUser: { id: string; name: string };
  priyaUser: { id: string; name: string };
  clientUser: { id: string; name: string };
  lead1Id: string;
  stageIdBySlug: Map<string, string>;
  adminHash: string;
  execHash: string;
  clientHash: string;
}

const INDIAN_CONTACTS = [
  ["Aarav Joshi", "Joshi Traders LLP", "Pune", "Maharashtra"],
  ["Neha Kapoor", "Kapoor Apparel Pvt Ltd", "Mumbai", "Maharashtra"],
  ["Ritesh Agarwal", "Agarwal Logistics India", "Jaipur", "Rajasthan"],
  ["Divya Menon", "Menon Biotech Labs", "Kochi", "Kerala"],
  ["Siddhant Verma", "Verma Constructions", "Lucknow", "Uttar Pradesh"],
  ["Pooja Kulkarni", "Kulkarni Food Exports", "Nashik", "Maharashtra"],
  ["Manish Tiwari", "Tiwari Agro Chemicals", "Indore", "Madhya Pradesh"],
  ["Sonal Deshmukh", "Deshmukh Fabrics", "Surat", "Gujarat"],
  ["Gaurav Bhatia", "Bhatia Tech Solutions", "Gurugram", "Haryana"],
  ["Anjali Nair", "Nair Coastal Foods", "Thiruvananthapuram", "Kerala"],
  ["Prashant Mehta", "Mehta Diamond Co", "Ahmedabad", "Gujarat"],
  ["Swati Gupta", "Gupta MedTech LLP", "Noida", "Uttar Pradesh"],
  ["Harshvardhan Rao", "Rao Infrastructure", "Hyderabad", "Telangana"],
  ["Komal Jain", "Jain Packaging Systems", "Bhopal", "Madhya Pradesh"],
  ["Yashwant Patil", "Patil Sugar & Allied", "Kolhapur", "Maharashtra"],
  ["Roshni Iyer", "Iyer Cloud Services", "Chennai", "Tamil Nadu"],
  ["Nitin Choudhary", "Choudhary Motors", "Chandigarh", "Chandigarh"],
  ["Pallavi Saxena", "Saxena Design Studio", "Bengaluru", "Karnataka"],
  ["Tarun Malhotra", "Malhotra Precision Engg", "Faridabad", "Haryana"],
  ["Bhavna Shah", "Shah Pharma Distributors", "Vadodara", "Gujarat"],
  ["Karanveer Singh", "Singh Freight Carriers", "Ludhiana", "Punjab"],
  ["Meenakshi Sundaram", "Sundaram Textiles", "Coimbatore", "Tamil Nadu"],
  ["Alok Pandey", "Pandey Builders Pvt Ltd", "Patna", "Bihar"],
  ["Shruti Chatterjee", "Chatterjee Media Works", "Kolkata", "West Bengal"],
  ["Vivek Gokhale", "Gokhale FinServe", "Thane", "Maharashtra"],
  ["Aarti Bansal", "Bansal Steel Rolling", "Raipur", "Chhattisgarh"],
  ["Sandeep Kulkarni", "Kulkarni Solar Energy", "Nagpur", "Maharashtra"],
  ["Nandini Hegde", "Hegde Coffee Roasters", "Mysuru", "Karnataka"],
  ["Chetan Gandhi", "Gandhi Overseas Trade", "Rajkot", "Gujarat"],
  ["Isha Bhardwaj", "Bhardwaj Wellness LLP", "Dehradun", "Uttarakhand"],
  ["Mayank Srivastava", "Srivastava Cold Storage", "Kanpur", "Uttar Pradesh"],
  ["Radhika Venkat", "Venkat Automations", "Bengaluru", "Karnataka"],
  ["Omkar Deshpande", "Deshpande Paper Mills", "Satara", "Maharashtra"],
  ["Tanvi Merchant", "Merchant Jewellery Co", "Mumbai", "Maharashtra"],
  ["Saurabh Khurana", "Khurana E-Commerce", "New Delhi", "Delhi"],
  ["Priyanka Sengupta", "Sengupta Diagnostics", "Kolkata", "West Bengal"],
  ["Akhil Reddy", "Reddy Pharma Formulations", "Hyderabad", "Telangana"],
  ["Simran Kaur", "Kaur Dairy Products", "Amritsar", "Punjab"],
  ["Hemant Sharma", "Sharma Timber Mart", "Jodhpur", "Rajasthan"],
  ["Mitali Parekh", "Parekh Polymer Tech", "Vapi", "Gujarat"],
  ["Devansh Trivedi", "Trivedi EdTech Pvt Ltd", "Ahmedabad", "Gujarat"],
  ["Kalyani Borkar", "Borkar Hospitality", "Panaji", "Goa"],
  ["Ujjwal Mishra", "Mishra Minerals LLP", "Ranchi", "Jharkhand"],
  ["Chaitra Shetty", "Shetty Marine Exports", "Mangaluru", "Karnataka"],
  ["Raghavendra Rao", "Rao Silicon Drives", "Bengaluru", "Karnataka"],
  ["Suhani Kapoor", "Kapoor Gourmet Foods", "Gurugram", "Haryana"],
  ["Prateek Garg", "Garg Steel Tubes", "Ghaziabad", "Uttar Pradesh"],
  ["Lavanya Krishnan", "Krishnan Organics", "Madurai", "Tamil Nadu"],
  ["Darshan Modi", "Modi Chemical Works", "Bharuch", "Gujarat"],
  ["Shweta Joshi", "Joshi Advisory Group", "Pune", "Maharashtra"],
  ["Arvind Nair", "Nair Precision Optics", "Ernakulam", "Kerala"],
  ["Jhanvi Patel", "Patel Ceramic Export", "Morbi", "Gujarat"],
  ["Kushal Rathore", "Rathore Minerals", "Udaipur", "Rajasthan"],
  ["Zoya Khan", "Khan Crafts International", "Jaipur", "Rajasthan"],
] as const;

function hoursAgo(h: number): Date {
  return new Date(Date.now() - h * 3600000);
}

function daysFromTodayAt(dayOffset: number, hour: number, minute = 0): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, hour, minute, 0, 0);
}

export async function seedRichDataset(prisma: PrismaClient, ctx: RichSeedBaseContext): Promise<void> {
  // 1. Additional Team Executives, Revoked User & Customer Accounts
  const vikramUser = await prisma.user.upsert({
    where: { email: "vikram@taxbeam.com" },
    update: {},
    create: {
      name: "Vikram Joshi",
      email: "vikram@taxbeam.com",
      phone: "+91 98200 44004",
      passwordHash: ctx.execHash,
      role: "SALES_EXECUTIVE",
      active: true,
      permissions: [...ROLE_DEFAULT_PERMISSIONS.SALES_EXECUTIVE],
    },
  });

  const meeraUser = await prisma.user.upsert({
    where: { email: "meera@taxbeam.com" },
    update: {},
    create: {
      name: "Meera Deshmukh",
      email: "meera@taxbeam.com",
      phone: "+91 98200 66006",
      passwordHash: ctx.execHash,
      role: "SALES_EXECUTIVE",
      active: true,
      permissions: ROLE_DEFAULT_PERMISSIONS.SALES_EXECUTIVE.filter((p) => p !== "reports"),
    },
  });

  await prisma.user.upsert({
    where: { email: "rohan.revoked@taxbeam.com" },
    update: {},
    create: {
      name: "Rohan Verma",
      email: "rohan.revoked@taxbeam.com",
      phone: "+91 98200 77007",
      passwordHash: ctx.execHash,
      role: "SALES_EXECUTIVE",
      active: false,
      permissions: [...ROLE_DEFAULT_PERMISSIONS.SALES_EXECUTIVE],
      revokedReason: "Contract completed — shifted leads cleanly to team pool.",
      revokedAt: daysFromTodayAt(-5, 16, 30),
      revokedByName: ctx.adminUser.name,
    },
  });

  const extraPortalAccounts = [
    { name: "Ananya Green", email: "ananya.client@greenleafexports.in", phone: "+91 98201 55005" },
    { name: "Deepak Steel", email: "deepak.client@apexsteel.co.in", phone: "+91 98201 66006" },
    { name: "Kavita Pharma", email: "kavita.client@meridianpharma.in", phone: "+91 98201 77007" },
    { name: "Suresh Kuber", email: "suresh.client@kuberbuilders.in", phone: "+91 98201 88008" },
  ];

  const portalUsersByEmail = new Map<string, string>();
  portalUsersByEmail.set("kiran@pateltraders.in", ctx.clientUser.id);
  for (const acc of extraPortalAccounts) {
    const saved = await prisma.user.upsert({
      where: { email: acc.email },
      update: {},
      create: {
        name: acc.name,
        email: acc.email,
        phone: acc.phone,
        passwordHash: ctx.clientHash,
        role: "CUSTOMER",
        active: true,
        permissions: [...ROLE_DEFAULT_PERMISSIONS.CUSTOMER],
      },
    });
    portalUsersByEmail.set(acc.email, saved.id);
  }

  // 2. Additional Categories (Active + Paused), Services (Active + Paused), Sources & Sub-Sources
  const extraCatAudit = await prisma.serviceCategory.upsert({
    where: { code: "STAT_AUDIT" },
    update: {},
    create: {
      code: "STAT_AUDIT",
      name: "Statutory & Internal Audit",
      description: "Company Act audit, tax audit 44AB & SOC compliance.",
      order: 4,
      active: true,
    },
  });

  await prisma.serviceCategory.upsert({
    where: { code: "LEGACY_EXCISE" },
    update: {},
    create: {
      code: "LEGACY_EXCISE",
      name: "Legacy Excise Closure",
      description: "Archived pre-GST assessment notices.",
      order: 5,
      active: false,
    },
  });

  await prisma.taxService.upsert({
    where: { code: "TAX_AUDIT_44AB" },
    update: {},
    create: {
      categoryId: extraCatAudit.id,
      code: "TAX_AUDIT_44AB",
      name: "Statutory & Tax Audit 44AB",
      defaultFeeInr: 65000,
      order: 1,
      active: true,
    },
  });

  await prisma.taxService.upsert({
    where: { code: "MSME_UDYAM" },
    update: {},
    create: {
      categoryId: extraCatAudit.id,
      code: "MSME_UDYAM",
      name: "MSME & Trademark Registration",
      defaultFeeInr: 12000,
      order: 2,
      active: true,
    },
  });

  await prisma.taxService.upsert({
    where: { code: "OLD_VAT_CLOSURE" },
    update: {},
    create: {
      categoryId: extraCatAudit.id,
      code: "OLD_VAT_CLOSURE",
      name: "Legacy VAT Assessment",
      defaultFeeInr: 18000,
      order: 3,
      active: false,
    },
  });

  await prisma.leadSource.upsert({
    where: { code: "WHATSAPP" },
    update: {},
    create: { code: "WHATSAPP", name: "WhatsApp Business", colorHex: "#16A34A", active: true },
  });
  await prisma.leadSource.upsert({
    where: { code: "EXHIBITION_ARCHIVED" },
    update: {},
    create: { code: "EXHIBITION_ARCHIVED", name: "2025 Trade Expo (Paused)", colorHex: "#94A3B8", active: false },
  });
  await prisma.leadSubSource.upsert({
    where: { code: "WA_GST_BOT" },
    update: {},
    create: { sourceCode: "WHATSAPP", code: "WA_GST_BOT", name: "WhatsApp GST Estimator", active: true },
  });
  await prisma.leadSubSource.upsert({
    where: { code: "PARTNER_MUMBAI" },
    update: {},
    create: { sourceCode: "PARTNER", code: "PARTNER_MUMBAI", name: "Mumbai CA Forum", active: true },
  });

  // Load lookup catalogs
  const [services, sources] = await Promise.all([
    prisma.taxService.findMany({ where: { active: true }, orderBy: { order: "asc" } }),
    prisma.leadSource.findMany({ where: { active: true }, orderBy: { createdAt: "asc" } }),
  ]);

  const leadStageSlugs = ["new-lead", "contacted", "qualified", "proposal-sent", "converted", "closed-lost"] as const;

  const custStageSlugs = ["onboarding-started", "documents-collected", "under-tax-review", "completed"] as const;

  const execPool = [ctx.rahulUser, ctx.priyaUser, vikramUser, meeraUser];
  const temps = ["HOT", "WARM", "COLD"] as const;
  const priorities = ["HIGH", "MEDIUM", "LOW"] as const;

  // 3. Upsert 15 Additional Rich Customers (TB-C-201..TB-C-215) -> total 16+ Customers
  const seededCustomers: Array<{
    id: string;
    fullName: string;
    businessName: string;
    phone: string;
    assignedToId: string | null;
    assignedToName: string | null;
  }> = [];

  for (let i = 0; i < 15; i++) {
    const code = `TB-C-${201 + i}`;
    const [fullName, businessName, city] = INDIAN_CONTACTS[i];
    const owner = execPool[i % execPool.length];
    const srv = services[i % Math.max(1, services.length)];
    const stageSlug = custStageSlugs[i % custStageSlugs.length];
    const stageId =
      ctx.stageIdBySlug.get(`CUSTOMER:${stageSlug}`) ?? ctx.stageIdBySlug.get("CUSTOMER:onboarding-started")!;
    const portalEnabled = i % 4 !== 1; // 11-12 enabled, 3-4 paused
    const email =
      i === 0
        ? "ananya.client@greenleafexports.in"
        : i === 1
          ? "deepak.client@apexsteel.co.in"
          : i === 2
            ? "kavita.client@meridianpharma.in"
            : i === 3
              ? "suresh.client@kuberbuilders.in"
              : `${fullName.toLowerCase().replace(/[^a-z]/g, ".")}@client${201 + i}.in`;
    const linkedUserId = portalUsersByEmail.get(email) ?? null;

    const cust = await prisma.customer.upsert({
      where: { customerCode: code },
      update: {},
      create: {
        customerCode: code,
        fullName,
        businessName,
        email,
        phone: `+91 98${String(310 + i)} ${String(41000 + i * 137).slice(0, 5)}`,
        gstOrPanRef: i % 3 === 0 ? `27AAAC${String.fromCharCode(65 + (i % 20))}${1000 + i}L1Z${(i % 8) + 1}` : null,
        serviceCategory: srv?.name ?? "GST Registration & Filing",
        customerStageId: stageId,
        assignedToId: owner.id,
        assignedToName: owner.name,
        userId: linkedUserId,
        portalEnabled,
        internalNotesSummary: `CONFIDENTIAL INTERNAL NOTE (${city}): client fee discount approved only up to 8%; monitor SLA.`,
        convertedAt: daysFromTodayAt(-(i % 24), 11 + (i % 6), 15),
      },
    });
    seededCustomers.push(cust);
  }

  // 4. Upsert 54 Active Rich Leads (TB-L-201..TB-L-254) + 2 Merged Duplicates (TB-L-298..299)
  const seededLeads: Array<{
    id: string;
    leadCode: string;
    fullName: string;
    businessName: string;
    phone: string;
    stageId: string;
    assignedToId: string | null;
    assignedToName: string | null;
    createdAt: Date;
  }> = [];

  for (let i = 0; i < INDIAN_CONTACTS.length; i++) {
    const [fullName, businessName, city, state] = INDIAN_CONTACTS[i];
    const leadCode = `TB-L-${201 + i}`;
    // Last 9 leads (45..53) are unassigned queue!
    const isUnassigned = i >= 45;
    const owner = isUnassigned ? null : execPool[i % execPool.length];
    const srv = services[i % Math.max(1, services.length)];
    const src = sources[i % Math.max(1, sources.length)];
    const stageSlug =
      i < 8
        ? "new-lead"
        : i < 18
          ? "contacted"
          : i < 28
            ? "qualified"
            : i < 38
              ? "proposal-sent"
              : i < 47
                ? "converted"
                : "closed-lost";
    const stageId = ctx.stageIdBySlug.get(`LEAD:${stageSlug}`) ?? ctx.stageIdBySlug.get("LEAD:new-lead")!;
    const temperature = temps[i % temps.length];
    const priority = priorities[i % priorities.length];

    // Spread createdAt: indices 0..5 today, 6..25 last 6 days, 26..53 days 7..27
    const dayOffset = i < 6 ? 0 : i < 26 ? -(1 + (i % 6)) : -(7 + ((i - 26) % 21));
    const createdAt = daysFromTodayAt(dayOffset, 9 + (i % 9), (i * 11) % 60);

    // Optional & edge-case coverage
    const gstOrPanRef =
      i === 44
        ? "37HB98876586568"
        : i % 5 === 0
          ? null
          : i % 2 === 0
            ? `27AAACK${9100 + i}L1Z${(i % 7) + 1}`
            : `ABCDE${1200 + i}F`;
    const estimatedValueInr = i % 9 === 0 ? 0 : (srv?.defaultFeeInr ?? 25000) + (i % 5) * 5000;
    const notesSummary =
      i % 7 === 0 ? "" : `Looking for ${srv?.name ?? "Tax Compliance"} package for ${businessName} (${city}).`;
    const linkedCustId =
      stageSlug === "converted" && seededCustomers[i % seededCustomers.length]
        ? seededCustomers[i % seededCustomers.length].id
        : null;

    const score = calculateLeadScore(
      {
        email: `${fullName.toLowerCase().replace(/\s+/g, ".")}@example${i}.in`,
        phone: `+91 98${String(400 + i)} ${String(20000 + i * 271).slice(0, 5)}`,
        priority,
        temperature,
        stageId,
        estimatedValueInr,
        lastCallAt: i % 2 === 0 ? hoursAgo(6 + (i % 48)).toISOString() : null,
      },
      stageSlug,
    );

    const savedLead = await prisma.lead.upsert({
      where: { leadCode },
      update: {},
      create: {
        leadCode,
        fullName,
        businessName,
        email: `${fullName.toLowerCase().replace(/[^a-z]/g, ".")}${i}@taxlead.in`,
        phone: `+91 98${String(400 + i)} ${String(20000 + i * 271).slice(0, 5)}`,
        categoryId: srv?.categoryId ?? null,
        serviceId: srv?.id ?? null,
        serviceCategory: srv?.name ?? "GST Registration & Filing",
        source: src?.code ?? "WEBSITE",
        subSource:
          src?.code === "WHATSAPP" ? "WhatsApp GST Estimator" : src?.code === "PARTNER" ? "Mumbai CA Forum" : null,
        priority,
        temperature,
        leadScore: score,
        tags: i % 3 === 0 ? ["GST", "Priority SLA"] : i % 3 === 1 ? ["Annual Compliance"] : [],
        city: i % 6 === 0 ? null : city,
        state: i % 6 === 0 ? null : state,
        gstOrPanRef,
        expectedOnboardingDate: i % 4 === 0 ? null : daysFromTodayAt((i % 15) + 2, 10, 0),
        stageId,
        assignedToId: owner?.id ?? null,
        assignedToName: owner?.name ?? null,
        mergedIntoLeadId: null,
        estimatedValueInr,
        notesSummary,
        convertedCustomerId: linkedCustId,
        lastCallAt: i % 2 === 0 ? daysFromTodayAt(Math.min(0, dayOffset), 14, 20) : null,
        nextFollowUpAt: i % 3 === 0 ? daysFromTodayAt((i % 5) + 1, 11, 30) : null,
        createdAt,
      },
    });
    seededLeads.push(savedLead);
  }

  // 2 Merged Duplicate Leads (verifies active queries hide mergedIntoLeadId != null)
  for (const idx of [0, 1]) {
    const mergeCode = `TB-L-${298 + idx}`;
    await prisma.lead.upsert({
      where: { leadCode: mergeCode },
      update: {},
      create: {
        leadCode: mergeCode,
        fullName: `Merged Duplicate Record ${idx + 1}`,
        businessName: "Duplicate Entry Archive Pvt Ltd",
        email: `merged.dup.${idx + 1}@taxlead.in`,
        phone: `+91 98000 0099${idx}`,
        serviceCategory: "GST Registration & Filing",
        source: "WEBSITE",
        priority: "LOW",
        temperature: "COLD",
        leadScore: 20,
        tags: ["Merged"],
        stageId: ctx.stageIdBySlug.get("LEAD:new-lead")!,
        assignedToId: ctx.rahulUser.id,
        assignedToName: ctx.rahulUser.name,
        mergedIntoLeadId: ctx.lead1Id,
        estimatedValueInr: 15000,
        notesSummary: "Merged into master lead TB-L-101.",
      },
    });
  }

  // 5. Populate Calls (68+), Tasks (56+), FollowUps (56+), Activities, StageLogs, Attachments, Alerts
  // Guard via rich-dataset threshold so repeated `db:seed` runs stay 100% idempotent without losing custom edits.
  const existingCallCount = await prisma.callLog.count();
  if (existingCallCount < 15) {
    const providers = ["ZOOM_PHONE", "RINGCENTRAL"] as const;
    const callStatuses = ["COMPLETED", "COMPLETED", "COMPLETED", "MISSED", "CONNECTED", "FAILED"] as const;
    const callOutcomes = [
      "INTERESTED",
      "DOCUMENTS_PENDING",
      "RESOLVED",
      "NO_ANSWER",
      "CALLBACK_REQUESTED",
      "NOT_INTERESTED",
    ] as const;

    const callBatch = [];
    // 12 Calls Today spanning all 6 hourly slots (9 AM .. 7 PM), split across ZOOM_PHONE & RINGCENTRAL
    const todaySlotHours = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
    for (let i = 0; i < todaySlotHours.length; i++) {
      const targetLead = seededLeads[i % seededLeads.length];
      const exec = execPool[i % execPool.length];
      const status = i % 4 === 3 ? "MISSED" : "COMPLETED";
      const outcome = status === "MISSED" ? "NO_ANSWER" : callOutcomes[i % 3];
      callBatch.push({
        provider: providers[i % 2],
        entityType: "LEAD",
        entityId: targetLead.id,
        entityName: targetLead.fullName,
        phoneNumber: targetLead.phone,
        executiveId: exec.id,
        executiveName: exec.name,
        status,
        outcome,
        durationSeconds: status === "MISSED" ? 0 : 115 + i * 24,
        notes: `Today's ${providers[i % 2] === "ZOOM_PHONE" ? "Zoom" : "RingCentral"} outreach with ${targetLead.fullName}.`,
        isOrphan: false,
        startedAt: daysFromTodayAt(0, todaySlotHours[i], (i * 7) % 50),
      });
    }

    // 28 Calls spread evenly across yesterday .. 6 days ago (every day covered for BOTH providers)
    for (let d = 1; d <= 6; d++) {
      for (let slot = 0; slot < 4; slot++) {
        const idx = d * 4 + slot;
        const targetCust = slot === 3 ? seededCustomers[idx % seededCustomers.length] : null;
        const targetLead = seededLeads[(idx + 6) % seededLeads.length];
        const exec = execPool[(d + slot) % execPool.length];
        const status = callStatuses[idx % callStatuses.length];
        const outcome = callOutcomes[idx % callOutcomes.length];
        callBatch.push({
          provider: providers[(d + slot) % 2],
          entityType: targetCust ? "CUSTOMER" : "LEAD",
          entityId: targetCust ? targetCust.id : targetLead.id,
          entityName: targetCust ? targetCust.fullName : targetLead.fullName,
          phoneNumber: targetCust ? targetCust.phone : targetLead.phone,
          executiveId: exec.id,
          executiveName: exec.name,
          status,
          outcome,
          durationSeconds: status === "MISSED" || status === "FAILED" ? 0 : 90 + idx * 17,
          notes: `Scheduled consultation & document follow-up (${status.toLowerCase()}).`,
          isOrphan: false,
          startedAt: daysFromTodayAt(-d, 10 + slot * 2, 15),
        });
      }
    }

    // 21 Calls spread across weeks 2..4 (days -7..-27 for 30d report buckets)
    for (let w = 0; w < 21; w++) {
      const dayBack = 7 + w;
      const targetLead = seededLeads[(w + 18) % seededLeads.length];
      const exec = execPool[w % execPool.length];
      const status = callStatuses[(w + 1) % callStatuses.length];
      callBatch.push({
        provider: providers[w % 2],
        entityType: "LEAD",
        entityId: targetLead.id,
        entityName: targetLead.fullName,
        phoneNumber: targetLead.phone,
        executiveId: exec.id,
        executiveName: exec.name,
        status,
        outcome: callOutcomes[w % callOutcomes.length],
        durationSeconds: status === "MISSED" ? 0 : 140 + w * 13,
        notes: `Historical qualification call regarding GST / ITR filing.`,
        isOrphan: false,
        startedAt: daysFromTodayAt(-dayBack, 11 + (w % 6), 20),
      });
    }

    // 7 Unlinked Orphan Inbound Calls ready for Convert-to-Lead testing
    for (let o = 0; o < 7; o++) {
      callBatch.push({
        provider: providers[o % 2],
        entityType: "LEAD",
        entityId: null,
        entityName: `Inbound Helpline Inquiry #${o + 1}`,
        phoneNumber: `+91 98990 7100${o}`,
        executiveId: o % 2 === 0 ? ctx.adminUser.id : ctx.rahulUser.id,
        executiveName: o % 2 === 0 ? ctx.adminUser.name : ctx.rahulUser.name,
        status: o % 2 === 0 ? "MISSED" : "COMPLETED",
        outcome: o % 2 === 0 ? "NO_ANSWER" : "CALLBACK_REQUESTED",
        durationSeconds: o % 2 === 0 ? 0 : 75,
        notes: `Unknown caller inquired about new company GST registration.`,
        isOrphan: true,
        startedAt: daysFromTodayAt(-(o % 3), 12 + o, 10),
      });
    }

    await prisma.callLog.createMany({ data: callBatch });
  }

  const existingTaskCount = await prisma.task.count();
  if (existingTaskCount < 15) {
    const taskBatch = [];
    for (let i = 0; i < 55; i++) {
      // Distribute across execs; keep vikram (index 2) 0 overdue tasks, give meera (index 3) extra overdue!
      const exec = i % 4 === 2 ? vikramUser : execPool[i % execPool.length];
      const status =
        i < 18
          ? "PENDING"
          : i < 32
            ? "IN_PROGRESS"
            : i < 42
              ? exec.id === vikramUser.id
                ? "COMPLETED"
                : "OVERDUE"
              : "COMPLETED";
      const priority = priorities[i % priorities.length];
      const isInternal = i >= 45;
      const useCustomer = !isInternal && i % 3 === 1;
      const targetLead = seededLeads[i % seededLeads.length];
      const targetCust = seededCustomers[i % seededCustomers.length];

      const dueDate =
        status === "OVERDUE"
          ? daysFromTodayAt(-(1 + (i % 5)), 15, 0)
          : status === "COMPLETED"
            ? daysFromTodayAt(-(i % 6), 17, 0)
            : daysFromTodayAt(i % 10, 14 + (i % 4), 30);

      taskBatch.push({
        title: isInternal
          ? `Internal SLA Audit Batch #${i - 44}`
          : `${priority === "HIGH" ? "Urgent: " : ""}Share Tax Scope & Checklist (#${i + 1})`,
        description: isInternal
          ? "Weekly internal compliance review across pending GST filings."
          : `Prepare engagement fee summary and KYC requirements list.`,
        priority,
        status,
        dueDate,
        completedAt: status === "COMPLETED" ? daysFromTodayAt(-(i % 7), 16, 15) : null,
        entityType: isInternal ? null : useCustomer ? "CUSTOMER" : "LEAD",
        entityId: isInternal ? null : useCustomer ? targetCust.id : targetLead.id,
        entityName: isInternal ? null : useCustomer ? targetCust.fullName : targetLead.fullName,
        assignedToId: exec.id,
        assignedToName: exec.name,
        createdByName: ctx.adminUser.name,
      });
    }
    await prisma.task.createMany({ data: taskBatch });
  }

  const existingFupCount = await prisma.followUp.count();
  if (existingFupCount < 15) {
    const channels = ["CALL", "EMAIL", "MEETING"] as const;
    const fupBatch = [];
    for (let i = 0; i < 55; i++) {
      // Keep Vikram clean of OVERDUE so scorecards show healthy vs at-risk differentiation
      const exec = i < 10 && i % 4 === 2 ? ctx.priyaUser : execPool[i % execPool.length];
      let status: "OVERDUE" | "UPCOMING" | "COMPLETED" = "UPCOMING";
      let scheduledAt = daysFromTodayAt(1 + (i % 14), 10 + (i % 7), 30);

      if (i < 8) {
        status = "OVERDUE";
        scheduledAt = daysFromTodayAt(-(1 + (i % 4)), 12, 0);
      } else if (i < 10) {
        // 2 expired UPCOMING follow-ups ready for /api/cron/reminders overdue sync
        status = "UPCOMING";
        scheduledAt = hoursAgo(2 + i);
      } else if (i < 20) {
        // Due Today
        status = "UPCOMING";
        scheduledAt = daysFromTodayAt(0, 11 + (i % 8), 0);
      } else if (i >= 36) {
        status = "COMPLETED";
        scheduledAt = daysFromTodayAt(-(1 + (i % 7)), 15, 0);
      }

      const useCust = i % 4 === 3;
      const targetLead = seededLeads[i % seededLeads.length];
      const targetCust = seededCustomers[i % seededCustomers.length];

      fupBatch.push({
        entityType: useCust ? "CUSTOMER" : "LEAD",
        entityId: useCust ? targetCust.id : targetLead.id,
        entityName: useCust ? targetCust.fullName : targetLead.fullName,
        phoneNumber: useCust ? targetCust.phone : targetLead.phone,
        scheduledAt,
        status,
        remarks:
          status === "OVERDUE"
            ? "Client callback pending for GST certificate verification."
            : status === "COMPLETED"
              ? "Walked client through ITR fee slab and collected PAN copy."
              : "Follow up on quotation sign-off and document checklist.",
        outcomeNote:
          status === "COMPLETED" ? "Confirmed retainer package; proceeding to next compliance milestone." : null,
        assignedToId: exec.id,
        assignedToName: exec.name,
        channelHint: channels[i % channels.length],
        completedAt: status === "COMPLETED" ? scheduledAt : null,
      });
    }
    await prisma.followUp.createMany({ data: fupBatch });
  }

  // 6. Supporting Activities, StageChangeLog, Attachments, PortalUpdates & Notifications
  const existingActivities = await prisma.activityEntry.count();
  if (existingActivities < 15) {
    const acts = [];
    for (let i = 0; i < 36; i++) {
      const targetLead = seededLeads[i % seededLeads.length];
      const exec = execPool[i % execPool.length];
      acts.push({
        entityType: i % 4 === 0 ? "CUSTOMER" : "LEAD",
        entityId: i % 4 === 0 ? seededCustomers[i % seededCustomers.length].id : targetLead.id,
        kind: (["NOTE", "CALL", "FOLLOW_UP", "STAGE_CHANGE"] as const)[i % 4],
        title: `Consultation Update #${i + 1}`,
        description: `Verified tax scope with ${targetLead.fullName} and updated next compliance action.`,
        actorName: exec.name,
        createdAt: daysFromTodayAt(-(i % 10), 11 + (i % 6), 10),
      });
    }
    await prisma.activityEntry.createMany({ data: acts });
  }

  const existingStageLogs = await prisma.stageChangeLog.count();
  if (existingStageLogs < 10) {
    await prisma.stageChangeLog.createMany({
      data: seededLeads.slice(0, 20).map((lead, idx) => ({
        entityType: "LEAD",
        entityId: lead.id,
        fromStageName: "New Lead",
        toStageName: leadStageSlugs[(idx % 4) + 1].replace("-", " ").replace(/\b\w/g, (m) => m.toUpperCase()),
        changedByName: lead.assignedToName ?? ctx.adminUser.name,
        changedAt: daysFromTodayAt(-(idx % 8), 14, 0),
      })),
    });
  }

  const existingAttachments = await prisma.leadAttachment.count();
  if (existingAttachments < 10) {
    const categories = ["GST_CERT", "PAN_CARD", "INCORPORATION", "BANK_STATEMENT", "OTHER"] as const;
    await prisma.leadAttachment.createMany({
      data: seededLeads.slice(0, 20).map((lead, idx) => ({
        leadId: lead.id,
        name: `${lead.leadCode}_${categories[idx % categories.length]}.pdf`,
        category: categories[idx % categories.length],
        sizeLabel: `${240 + idx * 18} KB`,
        uploadedByName: lead.assignedToName ?? ctx.adminUser.name,
        uploadedAt: daysFromTodayAt(-(idx % 9), 15, 30),
      })),
    });
  }

  const existingPortalUpdates = await prisma.portalUpdate.count();
  if (existingPortalUpdates < 10) {
    await prisma.portalUpdate.createMany({
      data: seededCustomers.slice(0, 14).map((cust, idx) => ({
        customerId: cust.id,
        title: idx % 2 === 0 ? "Compliance Documents Reviewed" : "Tax Filing Milestone Updated",
        message: "Your Tax Beam advisory team has updated your onboarding milestone status cleanly.",
        stageLabel: idx % 2 === 0 ? "Documents Collected" : "Under Tax Review",
        createdByName: cust.assignedToName ?? ctx.adminUser.name,
        createdAt: daysFromTodayAt(-(idx % 7), 16, 0),
      })),
    });
  }

  const existingNotifs = await prisma.notification.count();
  if (existingNotifs < 10) {
    const notifs = [];
    for (let i = 0; i < 26; i++) {
      const exec = execPool[i % execPool.length];
      const isPortal = i % 5 === 0;
      notifs.push({
        recipientRole: isPortal ? "CUSTOMER" : "SALES_EXECUTIVE",
        recipientUserId: isPortal ? ctx.clientUser.id : exec.id,
        category: (["LEAD_ASSIGNED", "STAGE_CHANGE", "TASK_DUE", "FOLLOW_UP", "PORTAL_UPDATE"] as const)[i % 5],
        title: isPortal ? "Portal Compliance Milestone Posted" : `CRM SLA Update #${i + 1}`,
        message: isPortal
          ? "Your tax engagement status was updated cleanly by your account executive."
          : `Lead ${seededLeads[i % seededLeads.length].leadCode} requires scheduled follow-up review.`,
        read: i % 3 === 0,
        entityType: isPortal ? "CUSTOMER" : "LEAD",
        entityId: isPortal ? seededCustomers[0].id : seededLeads[i % seededLeads.length].id,
        createdAt: daysFromTodayAt(-(i % 6), 10 + (i % 7), 0),
      });
    }
    await prisma.notification.createMany({ data: notifs });
  }

  const adminNotifCount = await prisma.notification.count({ where: { recipientRole: "SUPER_ADMIN" } });
  if (adminNotifCount === 0 && seededLeads.length > 0) {
    await prisma.notification.createMany({
      data: [
        {
          recipientRole: "SUPER_ADMIN",
          recipientUserId: ctx.adminUser.id,
          category: "STAGE_CHANGE",
          title: `High-Value Pipeline Stage Alert (${seededLeads[0].leadCode})`,
          message: `${seededLeads[0].fullName} (${seededLeads[0].businessName}) reached advanced compliance stage review.`,
          read: false,
          entityType: "LEAD",
          entityId: seededLeads[0].id,
          createdAt: daysFromTodayAt(0, 10, 15),
        },
        {
          recipientRole: "SUPER_ADMIN",
          recipientUserId: ctx.adminUser.id,
          category: "FOLLOW_UP",
          title: "Daily SLA & Overdue Escalation Summary",
          message: "Executive follow-up queue has overdue reminders requiring delegation review.",
          read: false,
          entityType: "LEAD",
          entityId: seededLeads[Math.min(1, seededLeads.length - 1)].id,
          createdAt: daysFromTodayAt(0, 9, 30),
        },
        {
          recipientRole: "SUPER_ADMIN",
          recipientUserId: ctx.adminUser.id,
          category: "PORTAL_UPDATE",
          title: "Portal Engagement Milestone Published",
          message: `${seededCustomers[0]?.businessName ?? "Client"} portal timeline updated successfully.`,
          read: true,
          entityType: "CUSTOMER",
          entityId: seededCustomers[0]?.id,
          createdAt: daysFromTodayAt(-1, 16, 45),
        },
      ],
    });
  }
}
