import type { Metadata } from "next";
import { Suspense } from "react";
import { ModuleSkeleton } from "@/components/ui";
import { SettingsContent } from "./SettingsContent";

export const metadata: Metadata = {
  title: "Settings & Integrations",
  description: "Users, configurable pipeline stages, Zoom Phone & RingCentral connections, and PWA branding.",
};

export default function SettingsPage() {
  return (
    <Suspense fallback={<ModuleSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
