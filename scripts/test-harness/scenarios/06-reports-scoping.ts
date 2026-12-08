import { prisma } from "@/lib/server";
import type { DashboardOverviewData } from "@/types";
import { assert, assertEqual, type VerificationSuite } from "../assertions";
import type { AuthenticatedClients } from "./01-auth-and-rbac";

export async function runReportsScopingScenario(
  suite: VerificationSuite,
  clients: AuthenticatedClients,
): Promise<void> {
  await suite.runStep("06.1 Dashboard analytics enforce strict role scoping (Admin vs Sales Executive)", async () => {
    const [adminDash, rahulDash] = await Promise.all([
      clients.admin.request<DashboardOverviewData>("/api/reports/dashboard"),
      clients.rahul.request<DashboardOverviewData>("/api/reports/dashboard"),
    ]);

    assertEqual(adminDash.status, 200, "Admin dashboard API failed");
    assertEqual(rahulDash.status, 200, "Rahul dashboard API failed");
    assert(adminDash.data && rahulDash.data, "Dashboard payloads missing");

    assert(
      adminDash.data.executiveStats.length >= 2,
      "Super Admin dashboard must list team executives",
    );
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
}
