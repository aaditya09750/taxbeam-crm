import type { Metadata } from "next";
import { Suspense } from "react";
import { ModuleSkeleton } from "@/components/ui";
import { FollowUpsContent } from "./FollowUpsContent";

export const metadata: Metadata = {
  title: "Follow-Ups",
  description: "Scheduled and overdue Tax Beam follow-ups & callback reminders.",
};

export default function FollowUpsPage() {
  return (
    <Suspense fallback={<ModuleSkeleton />}>
      <FollowUpsContent />
    </Suspense>
  );
}
