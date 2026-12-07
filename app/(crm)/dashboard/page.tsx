import type { Metadata } from "next";
import { Suspense } from "react";
import { crmServerService } from "@/services/server/crmServerService";
import { ModuleSkeleton } from "@/components/ui";
import { DashboardContent } from "./DashboardContent";

export const metadata: Metadata = {
  title: "CRM Dashboard",
  description: "Overview of Tax Beam leads, customers, calling activity, tasks, and follow-ups.",
};

export default async function DashboardPage() {
  const snapshot = await crmServerService.getDashboardSnapshot();

  return (
    <Suspense fallback={<ModuleSkeleton />}>
      <DashboardContent initialData={snapshot} />
    </Suspense>
  );
}
