import type { Metadata } from "next";
import { Suspense } from "react";
import { ModuleSkeleton } from "@/components/ui";
import { TasksContent } from "./TasksContent";

export const metadata: Metadata = {
  title: "Task Management",
  description: "Assign, track, and complete Tax Beam sales executive tasks.",
};

export default function TasksPage() {
  return (
    <Suspense fallback={<ModuleSkeleton />}>
      <TasksContent />
    </Suspense>
  );
}
