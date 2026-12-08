import type { Metadata } from "next";
import { PortalProfileContent } from "@/components/modules/portal";

export const metadata: Metadata = {
  title: "Business Profile",
  description: "Authorized personal and business profile details on Tax Beam Customer Portal.",
};

export default function CustomerPortalProfilePage() {
  return <PortalProfileContent />;
}
