import type { Metadata } from "next";
import { Suspense } from "react";
import { ModuleSkeleton } from "@/components/ui";
import { CallsContent } from "./CallsContent";

export const metadata: Metadata = {
  title: "Calls & Logs",
  description: "Zoom Phone and RingCentral click-to-call logs, outcomes, notes, and recordings.",
};

export default function CallsPage() {
  return (
    <Suspense fallback={<ModuleSkeleton />}>
      <CallsContent />
    </Suspense>
  );
}
