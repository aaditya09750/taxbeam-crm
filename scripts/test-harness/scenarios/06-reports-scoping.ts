import { prisma } from "@/lib/server";
import type { CallLog, Customer, DashboardOverviewData, FollowUpItem, Lead, TaskItem } from "@/types";
import { assert, assertEqual, type VerificationSuite } from "../assertions";
import type { AuthenticatedClients } from "./01-auth-and-rbac";

export async function runReportsScopingScenario(
  suite: VerificationSuite,
  clients: AuthenticatedClients,
): Promise<void> {
  await suite.runStep("06.1 Dashboard analytics enforce strict role scoping & exact DB math", async () => {
    const [adminDash, rahulDash] = await Promise.all([
      clients.admin.request<DashboardOverviewData>("/api/reports/dashboard"),
      clients.rahul.request<DashboardOverviewData>("/api/reports/dashboard"),
    ]);

    assertEqual(adminDash.status, 200, "Admin dashboard API failed");
    assertEqual(rahulDash.status, 200, "Rahul dashboard API failed");
    assert(adminDash.data && rahulDash.data, "Dashboard payloads missing");

    assert(adminDash.data.executiveStats.length >= 2, "Super Admin dashboard must list team executives");
    assertEqual(
      rahulDash.data.executiveStats.length,
      1,
      "Sales Executive dashboard executiveStats must ONLY expose themselves",
    );
    assertEqual(
      rahulDash.data.executiveStats[0]?.executiveId,
      clients.rahulUser.id,
      "Sales Executive stat row must belong to Rahul",
    );
    assertEqual(
      rahulDash.data.executiveStats[0]?.weeklyPulse?.length,
      7,
      "Executive weeklyPulse must provide real 7-day trend points",
    );

    const activeLeadsDb = await prisma.lead.count({
      where: { OR: [{ mergedIntoLeadId: null }, { mergedIntoLeadId: { isSet: false } }] },
    });
    assertEqual(adminDash.data.totalLeads, activeLeadsDb, "Admin totalLeads must match unmerged leads in MongoDB");

    const stageDistTotal = adminDash.data.stageDistribution.reduce((sum, s) => sum + s.count, 0);
    assertEqual(stageDistTotal, adminDash.data.totalLeads, "Stage distribution sum must equal totalLeads");

    const stageDistValueSum = adminDash.data.stageDistribution.reduce((sum, s) => sum + (s.valueInr ?? 0), 0);
    assertEqual(
      stageDistValueSum,
      adminDash.data.pipelineValueInr,
      "Stage distribution valueInr sum must match dashboard pipelineValueInr",
    );

    const dbTotalCalls = await prisma.callLog.count();
    assertEqual(adminDash.data.totalCalls, dbTotalCalls, "Admin totalCalls must match MongoDB CallLog count");

    // Verify real Zoom vs RingCentral split with zero synthetic Math.max(1) inflation
    const providerTrends = adminDash.data.callTrendsByProvider;
    assert(providerTrends, "callTrendsByProvider must be returned");
    assertEqual(providerTrends.ALL["7d"].length, 7, "7d chart must contain exact 7 daily points");
    for (let i = 0; i < 7; i++) {
      assertEqual(
        providerTrends.ALL["7d"][i].calls,
        providerTrends.ZOOM_PHONE["7d"][i].calls + providerTrends.RINGCENTRAL["7d"][i].calls,
        `7d day[${i}] ALL calls must equal ZOOM_PHONE + RINGCENTRAL calls`,
      );
    }

    const rahulPendingTasksDb = await prisma.task.count({
      where: { assignedToId: clients.rahulUser.id, status: { not: "COMPLETED" } },
    });
    assertEqual(
      rahulDash.data.pendingTasks,
      rahulPendingTasksDb,
      "Sales Executive pendingTasks must equal DB tasks assigned only to Rahul",
    );

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const rahulCallsTodayDb = await prisma.callLog.count({
      where: { executiveId: clients.rahulUser.id, startedAt: { gte: startOfToday } },
    });
    assertEqual(
      rahulDash.data.callsToday,
      rahulCallsTodayDb,
      "Sales Executive callsToday must match today's calls for Rahul only",
    );
  });

  await suite.runStep(
    "06.2 Verify 50+ seeded pagination density & dynamic filter slices across all modules",
    async () => {
      const [leadsRes, callsRes, tasksRes, fupsRes, custsRes] = await Promise.all([
        clients.admin.request<Lead[]>("/api/leads"),
        clients.admin.request<CallLog[]>("/api/calls"),
        clients.admin.request<TaskItem[]>("/api/tasks"),
        clients.admin.request<FollowUpItem[]>("/api/follow-ups"),
        clients.admin.request<Customer[]>("/api/customers"),
      ]);

      assertEqual(leadsRes.status, 200, "Admin GET /api/leads failed");
      assertEqual(callsRes.status, 200, "Admin GET /api/calls failed");
      assertEqual(tasksRes.status, 200, "Admin GET /api/tasks failed");
      assertEqual(fupsRes.status, 200, "Admin GET /api/follow-ups failed");
      assertEqual(custsRes.status, 200, "Admin GET /api/customers failed");

      const leads = leadsRes.data ?? [];
      const calls = callsRes.data ?? [];
      const tasks = tasksRes.data ?? [];
      const fups = fupsRes.data ?? [];
      const custs = custsRes.data ?? [];

      assert(leads.length >= 50, `Expected 50+ leads for pagination coverage (got ${leads.length})`);
      assert(calls.length >= 50, `Expected 50+ calls for pagination & chart coverage (got ${calls.length})`);
      assert(tasks.length >= 50, `Expected 50+ tasks for pagination coverage (got ${tasks.length})`);
      assert(fups.length >= 50, `Expected 50+ follow-ups for pagination coverage (got ${fups.length})`);
      assert(custs.length >= 12, `Expected 12+ customers for portal/stage matrix (got ${custs.length})`);

      // Verify all key filter subsets have non-zero live records
      assert(
        leads.some((l) => !l.assignedToId),
        "Unassigned queue filter requires unassigned leads",
      );
      assert(
        leads.some((l) => l.temperature === "HOT"),
        "Hot filter requires HOT leads",
      );
      assert(
        calls.some((c) => c.provider === "ZOOM_PHONE") && calls.some((c) => c.provider === "RINGCENTRAL"),
        "Calls require both ZOOM_PHONE and RINGCENTRAL records",
      );
      assert(
        calls.some((c) => c.isOrphan),
        "Calls Orphan tab requires orphan inbound calls",
      );
      assert(
        tasks.some((t) => t.status === "OVERDUE") && tasks.some((t) => t.status === "COMPLETED"),
        "Tasks require OVERDUE and COMPLETED records",
      );
      assert(
        fups.some((f) => f.status === "OVERDUE") && fups.some((f) => f.status === "UPCOMING"),
        "Follow-ups require OVERDUE and UPCOMING records",
      );
      assert(
        custs.some((c) => c.portalEnabled) && custs.some((c) => !c.portalEnabled),
        "Customers require both portalEnabled and paused records",
      );
    },
  );
}
