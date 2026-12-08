import type { LeadAttachment, LeadSourceConfig, LeadSubSourceConfig, SavedLeadView } from "@/types";

export const MOCK_LEAD_SOURCES: LeadSourceConfig[] = [
  { id: "src-web", code: "WEBSITE", name: "Website Inquiry", colorHex: "#84AD22", active: true },
  { id: "src-ref", code: "REFERRAL", name: "Client Referral", colorHex: "#15803D", active: true },
  { id: "src-cold", code: "COLD_CALL", name: "Outbound Call", colorHex: "#B45309", active: true },
  { id: "src-part", code: "PARTNER", name: "CA / Partner Network", colorHex: "#1B3B2B", active: true },
  { id: "src-mail", code: "INBOUND_EMAIL", name: "Direct Email", colorHex: "#68705B", active: true },
  { id: "src-oth", code: "OTHER", name: "Other Channels", colorHex: "#909882", active: true },
];

export const MOCK_LEAD_SUB_SOURCES: LeadSubSourceConfig[] = [
  { id: "sub-1", sourceCode: "WEBSITE", code: "GST_CALC_LP", name: "GST Calculator Form", active: true },
  { id: "sub-2", sourceCode: "WEBSITE", code: "INC_HERO_CTA", name: "Incorporation Callback Form", active: true },
  { id: "sub-3", sourceCode: "PARTNER", code: "CA_PUNE_CHAPTER", name: "Pune CA Referral Desk", active: true },
  { id: "sub-4", sourceCode: "REFERRAL", code: "EXISTING_CLIENT", name: "Existing Tax Beam Client", active: true },
];

export const MOCK_SAVED_VIEWS: SavedLeadView[] = [
  {
    id: "view-hot",
    name: "Hot Priority Queue",
    quickFilter: "hot",
    stageFilter: "all",
    sourceFilter: "all",
    temperatureFilter: "HOT",
  },
  {
    id: "view-gst-prop",
    name: "Proposal Closing Queue",
    quickFilter: "all",
    stageFilter: "stg-lead-proposal",
    sourceFilter: "all",
    temperatureFilter: "all",
  },
];

export const MOCK_LEAD_ATTACHMENTS: LeadAttachment[] = [
  {
    id: "att-001",
    leadId: "lead-001",
    name: "Kulkarni_Logistics_GST_Profile.pdf",
    category: "GST_CERT",
    sizeLabel: "420 KB",
    uploadedByName: "Rahul Sharma",
    uploadedAt: "2026-12-06T11:22:00Z",
  },
  {
    id: "att-002",
    leadId: "lead-002",
    name: "FreshCart_Director_KYC_Pack.pdf",
    category: "KYC",
    sizeLabel: "1.1 MB",
    uploadedByName: "Rahul Sharma",
    uploadedAt: "2026-12-05T15:10:00Z",
  },
];
