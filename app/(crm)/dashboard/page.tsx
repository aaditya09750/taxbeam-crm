import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { prisma, SESSION_COOKIE_NAME, verifySessionToken, type AuthenticatedSession } from "@/lib/server";
import { crmServerService } from "@/services/server/crmServerService";
import { reportServerService } from "@/services/server/reportServerService";
import type { ModuleKey, UserRole } from "@/types";
import { ModuleSkeleton } from "@/components/ui";
import { DashboardContent } from "./DashboardContent";

export const metadata: Metadata = {
  title: "CRM Dashboard",
  description: "Overview of Tax Beam leads, customers, calling activity, tasks, and follow-ups.",
};

async function loadInitialDashboardData() {
  if (process.env.NEXT_PUBLIC_DATA_MODE === "api") {
    try {
      const cookieStore = await cookies();
      const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
      const claims = await verifySessionToken(token);
      if (claims) {
        const user = await prisma.user.findUnique({
          where: { id: claims.sub },
          select: { id: true, name: true, email: true, phone: true, role: true, active: true, permissions: true },
        });
        if (user && user.active && user.role !== "CUSTOMER") {
          const session: AuthenticatedSession = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role as UserRole,
            permissions: user.permissions as ModuleKey[],
          };
          return await reportServerService.getDashboardOverview(session);
        }
      }
    } catch {
      // Fallback cleanly to default snapshot on unauthenticated or pre-seed boot
    }
  }
  return crmServerService.getDashboardSnapshot();
}

export default async function DashboardPage() {
  const snapshot = await loadInitialDashboardData();

  return (
    <Suspense fallback={<ModuleSkeleton />}>
      <DashboardContent initialData={snapshot} />
    </Suspense>
  );
}
