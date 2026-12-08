import type { Metadata } from "next";
import { LeadCreateContent } from "./LeadCreateContent";

export const metadata: Metadata = {
  title: "Add Lead",
  description: "Create a new Tax Beam inquiry and assign a sales executive.",
};

export default function AddLeadPage() {
  return <LeadCreateContent />;
}
