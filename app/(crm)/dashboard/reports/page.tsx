import type { Metadata } from "next";
import { Suspense } from "react";
import { ModuleSkeleton } from "@/components/ui";
import { ReportsContent } from "./ReportsContent";

export const metadata: Metadata = {
  title: "Reports & Analytics",
  description: "Super Administrator overview & executive sales activity scorecards.",
};

export default function ReportsPage() {
  return (
    <Suspense fallback={<ModuleSkeleton />}>
      <ReportsContent />
    </Suspense>
  );
}
