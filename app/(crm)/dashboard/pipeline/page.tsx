import type { Metadata } from "next";
import { Suspense } from "react";
import { ModuleSkeleton } from "@/components/ui";
import { PipelineContent } from "./PipelineContent";

export const metadata: Metadata = {
  title: "Sales Pipeline",
  description: "Track leads through configurable Tax Beam sales pipeline stages.",
};

export default function PipelinePage() {
  return (
    <Suspense fallback={<ModuleSkeleton />}>
      <PipelineContent />
    </Suspense>
  );
}
