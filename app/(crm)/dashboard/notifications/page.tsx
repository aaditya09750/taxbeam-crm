import type { Metadata } from "next";
import { Suspense } from "react";
import { ModuleSkeleton } from "@/components/ui";
import { NotificationsContent } from "./NotificationsContent";

export const metadata: Metadata = {
  title: "Notifications",
  description: "In-app reminders, stage notifications & overdue alerts.",
};

export default function NotificationsPage() {
  return (
    <Suspense fallback={<ModuleSkeleton />}>
      <NotificationsContent />
    </Suspense>
  );
}
