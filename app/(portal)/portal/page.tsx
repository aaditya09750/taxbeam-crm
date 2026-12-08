import type { Metadata } from "next";
import { PortalOverviewContent } from "@/components/modules/portal";

export const metadata: Metadata = {
  title: "Filing Progress & Status",
  description: "Track your GST, ITR, and business incorporation status on Tax Beam Customer Portal.",
};

export default function CustomerPortalHomePage() {
  return <PortalOverviewContent />;
}
