import type { BrandSettings } from "@/types";

export const DEFAULT_BRAND_SETTINGS: BrandSettings = {
  companyName: "Tax Beam",
  portalSubtitle: "CRM & Client Operations",
  customDomain: "crm.taxbeam.com",
  logoUrl: "/icons/taxbeam-mark.svg",
  primaryAccentHex: "#D2EE39",
  pwaEnabled: true,
};

export const AUTH_SHOWCASE_SLIDES = [
  {
    headline: "Built for fast client follow-ups and clear conversions",
    body: "Manage Tax Beam leads, click-to-call logs via Zoom Phone & RingCentral, tasks, and customer status updates in one unified workspace.",
  },
  {
    headline: "Track every pipeline stage with live accountability",
    body: "Keep sales executives aligned with instant reminders, overdue alerts, and automatic client milestone progress.",
  },
  {
    headline: "Dedicated privacy wall for your Tax Beam clients",
    body: "Customers sign into a private status portal to track progress updates without ever seeing internal sales remarks.",
  },
] as const;
