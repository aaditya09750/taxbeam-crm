import type { AuthSessionUser, ManagedUser } from "@/types";
import { assert, assertEqual, type VerificationSuite } from "../assertions";
import type { TestContext } from "../config";
import { RoleHttpClient } from "../httpClient";

export interface AuthenticatedClients {
  admin: RoleHttpClient;
  rahul: RoleHttpClient;
  priya: RoleHttpClient;
  kiran: RoleHttpClient;
  adminUser: AuthSessionUser;
  rahulUser: AuthSessionUser;
  priyaUser: AuthSessionUser;
  kiranUser: AuthSessionUser;
}

export async function runAuthAndRbacScenario(
  ctx: TestContext,
  suite: VerificationSuite,
): Promise<AuthenticatedClients> {
  const anon = new RoleHttpClient("Anonymous", ctx.baseUrl);
  const admin = new RoleHttpClient("SuperAdmin", ctx.baseUrl);
  const rahul = new RoleHttpClient("Rahul", ctx.baseUrl);
  const priya = new RoleHttpClient("Priya", ctx.baseUrl);
  const kiran = new RoleHttpClient("Kiran", ctx.baseUrl);

  let adminUser!: AuthSessionUser;
  let rahulUser!: AuthSessionUser;
  let priyaUser!: AuthSessionUser;
  let kiranUser!: AuthSessionUser;

  await suite.runStep("01.1 Health check & unauthenticated 401 enforcement", async () => {
    const healthRes = await fetch(`${ctx.baseUrl}/api/health`);
    assertEqual(healthRes.status, 200, "Health endpoint should respond 200");

    for (const route of ["/api/leads", "/api/tasks", "/api/follow-ups", "/api/portal/overview", "/api/users"]) {
      const res = await anon.request(route);
      assertEqual(res.status, 401, `Anonymous GET ${route} must return 401`);
    }
  });

  await suite.runStep("01.2 Reject suspended user & invalid credentials cleanly", async () => {
    const suspendedClient = new RoleHttpClient("SiddharthSuspended", ctx.baseUrl);
    const suspended = await suspendedClient.login("siddharth@taxbeam.com", "Sales@123");
    assertEqual(suspended.status, 403, "Suspended user login must fail with 403");
    assertEqual(suspended.error?.code, "ACCOUNT_SUSPENDED", "Error code must be ACCOUNT_SUSPENDED");

    const badPass = await anon.login("admin@taxbeam.com", "WrongPassword!99");
    assertEqual(badPass.status, 401, "Wrong password must return 401");
  });

  await suite.runStep("01.3 Multi-role credential sign-in & /api/auth/me cookie verification", async () => {
    const [aRes, rRes, pRes, kRes] = await Promise.all([
      admin.login("admin@taxbeam.com", "Admin@123"),
      rahul.login("rahul@taxbeam.com", "Sales@123"),
      priya.login("priya@taxbeam.com", "Sales@123"),
      kiran.login("kiran@pateltraders.in", "Client@123"),
    ]);

    assertEqual(aRes.status, 200, "Admin login must succeed");
    assertEqual(rRes.status, 200, "Rahul login must succeed");
    assertEqual(pRes.status, 200, "Priya login must succeed");
    assertEqual(kRes.status, 200, "Kiran login must succeed");

    const [aMe, rMe, pMe, kMe] = await Promise.all([
      admin.request<AuthSessionUser>("/api/auth/me"),
      rahul.request<AuthSessionUser>("/api/auth/me"),
      priya.request<AuthSessionUser>("/api/auth/me"),
      kiran.request<AuthSessionUser>("/api/auth/me"),
    ]);

    assert(aMe.ok && aMe.data, "Admin /api/auth/me failed");
    assert(rMe.ok && rMe.data, "Rahul /api/auth/me failed");
    assert(pMe.ok && pMe.data, "Priya /api/auth/me failed");
    assert(kMe.ok && kMe.data, "Kiran /api/auth/me failed");

    adminUser = aMe.data;
    rahulUser = rMe.data;
    priyaUser = pMe.data;
    kiranUser = kMe.data;

    assertEqual(adminUser.role, "SUPER_ADMIN", "Expected SUPER_ADMIN role");
    assertEqual(rahulUser.role, "SALES_EXECUTIVE", "Expected SALES_EXECUTIVE role");
    assertEqual(kiranUser.role, "CUSTOMER", "Expected CUSTOMER role");
  });

  await suite.runStep("01.4 RBAC boundary lockouts (Customer & Sales Executive)", async () => {
    const execDirectory = await rahul.request<ManagedUser[]>("/api/users");
    assertEqual(execDirectory.status, 200, "Sales Executive can read active CRM assignee directory");
    assert(
      (execDirectory.data ?? []).every((u) => u.active && u.role !== "CUSTOMER"),
      "Sales Executive user directory must never leak Customer or revoked accounts",
    );

    const execCreateUser = await rahul.request("/api/users", {
      method: "POST",
      body: JSON.stringify({
        name: "Unauthorized Staff",
        email: `${ctx.runTag.toLowerCase()}.unauth@taxbeam-test.in`,
        phone: "+91 98111 22334",
        role: "SALES_EXECUTIVE",
      }),
    });
    assertEqual(execCreateUser.status, 403, "Sales Executive must receive 403 on POST /api/users");

    const execPerms = await rahul.request(`/api/users/${rahulUser.id}/permissions`, {
      method: "PATCH",
      body: JSON.stringify({ role: "SUPER_ADMIN" }),
    });
    assertEqual(execPerms.status, 403, "Sales Executive must receive 403 elevating permissions");

    const execRevoke = await rahul.request(`/api/users/${priyaUser.id}/revoke`, {
      method: "POST",
      body: JSON.stringify({ reason: "Unauthorized attempt" }),
    });
    assertEqual(execRevoke.status, 403, "Sales Executive must receive 403 revoking users");

    const execCron = await rahul.request("/api/cron/reminders", { method: "POST" });
    assertEqual(execCron.status, 403, "Sales Executive must receive 403 on /api/cron/reminders");

    for (const crmRoute of [
      "/api/leads",
      "/api/tasks",
      "/api/follow-ups",
      "/api/calls",
      "/api/customers",
      "/api/reports/dashboard",
      "/api/users",
    ]) {
      const custRes = await kiran.request(crmRoute);
      assertEqual(custRes.status, 403, `Customer must receive 403 on CRM route ${crmRoute}`);
    }
  });

  await suite.runStep("01.5 Admin creates user, tunes permissions, revokes & reactivates cleanly", async () => {
    const tempEmail = `${ctx.runTag.toLowerCase()}.staff@taxbeam-test.in`;
    const createRes = await admin.request<ManagedUser>("/api/users", {
      method: "POST",
      body: JSON.stringify({
        name: `${ctx.runTag} Temp Staff`,
        email: tempEmail,
        phone: "+91 98111 77889",
        role: "SALES_EXECUTIVE",
      }),
    });
    assertEqual(createRes.status, 201, "Admin user creation must succeed (201)");
    assert(createRes.data, "Created user missing");
    const staffId = createRes.data.id;
    ctx.createdUserIds.push(staffId);

    const staffClient = new RoleHttpClient("TempStaff", ctx.baseUrl);
    const loginRes = await staffClient.login(tempEmail, "TaxBeam@2026");
    assertEqual(loginRes.status, 200, "Newly created staff user must sign in with temporary password");

    const permRes = await admin.request<ManagedUser>(`/api/users/${staffId}/permissions`, {
      method: "PATCH",
      body: JSON.stringify({ permissions: ["dashboard", "leads"] }),
    });
    assertEqual(permRes.status, 200, "Permission update must succeed (200)");
    assertEqual(permRes.data?.permissions.length, 2, "Updated permission set must persist");

    const tasksBlocked = await staffClient.request("/api/tasks");
    assertEqual(tasksBlocked.status, 403, "Removed module permission (tasks) must block access (403)");

    const revokeRes = await admin.request(`/api/users/${staffId}/revoke`, {
      method: "POST",
      body: JSON.stringify({ reason: `${ctx.runTag} Verification suspension test` }),
    });
    assertEqual(revokeRes.status, 200, "Admin revoke user failed");

    const meRevoked = await staffClient.request("/api/auth/me");
    assertEqual(meRevoked.status, 403, "Revoked user live session must immediately receive 403");

    const reactivateRes = await admin.request(`/api/users/${staffId}/reactivate`, {
      method: "POST",
    });
    assertEqual(reactivateRes.status, 200, "Admin reactivate user failed");

    const meRestored = await staffClient.request<AuthSessionUser>("/api/auth/me");
    assertEqual(meRestored.status, 200, "Reactivated user session must resume cleanly (200)");
  });

  return { admin, rahul, priya, kiran, adminUser, rahulUser, priyaUser, kiranUser };
}
