import type { Metadata } from "next";
import { Suspense } from "react";
import { ModuleSkeleton } from "@/components/ui";
import { LeadsContent } from "./LeadsContent";

export const metadata: Metadata = {
  title: "Leads Management",
  description: "Capture, search, filter, assign, call, and convert Tax Beam leads.",
};

export default function LeadsPage() {
  return (
    <Suspense fallback={<ModuleSkeleton />}>
      <LeadsContent />
    </Suspense>
  );
}
