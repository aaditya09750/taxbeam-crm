import type { Metadata } from "next";
import { PortalNotificationsContent } from "@/components/modules/portal";

export const metadata: Metadata = {
  title: "Status Notifications",
  description: "Client-facing progress notifications from Tax Beam.",
};

export default function CustomerPortalNotificationsPage() {
  return <PortalNotificationsContent />;
}
