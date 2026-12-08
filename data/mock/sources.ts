import type {
  LeadAttachment,
  LeadSourceConfig,
  LeadSubSourceConfig,
  SavedLeadView,
  ServiceCategoryConfig,
  TaxServiceConfig,
} from "@/types";

export const MOCK_SERVICE_CATEGORIES: ServiceCategoryConfig[] = [
  {
    id: "cat-gst",
    code: "GST",
    name: "GST & Indirect Tax",
    description: "GST registrations, monthly GSTR-1/3B filings, LUT & annual reconciliation",
    order: 1,
    active: true,
  },
  {
    id: "cat-inc",
    code: "INCORP",
    name: "Company & Entity Incorporation",
    description: "Private Limited, LLP, OPC & MSME incorporation bundles",
    order: 2,
    active: true,
  },
  {
    id: "cat-itr",
    code: "ITR_AUDIT",
    name: "ITR & Corporate Tax Advisory",
    description: "Corporate ITR-6, individual ITR filings & statutory 44AB tax audits",
    order: 3,
    active: true,
  },
  {
    id: "cat-retainer",
    code: "BOOKKEEPING",
    name: "Bookkeeping & Retainer",
    description: "Monthly accounting close, MIS & GST/MCA retainer packages",
    order: 4,
    active: true,
  },
  {
    id: "cat-tds",
    code: "TDS_PAYROLL",
    name: "TDS & Payroll Compliance",
    description: "Quarterly 24Q/26Q returns, challan generation & PF/ESIC compliance",
    order: 5,
    active: true,
  },
];

export const MOCK_TAX_SERVICES: TaxServiceConfig[] = [
  {
    id: "srv-gst-reg",
    categoryId: "cat-gst",
    code: "GST_REG_FILING",
    name: "GST Registration & Filing",
    defaultFeeInr: 18000,
    order: 1,
    active: true,
  },
  {
    id: "srv-gst-annual",
    categoryId: "cat-gst",
    code: "GST_ANNUAL_AUDIT",
    name: "GSTR-9 / 9C Annual Reconciliation",
    defaultFeeInr: 32000,
    order: 2,
    active: true,
  },
  {
    id: "srv-inc-pvt",
    categoryId: "cat-inc",
    code: "COMPANY_INCORP",
    name: "Company Incorporation",
    defaultFeeInr: 25000,
    order: 1,
    active: true,
  },
  {
    id: "srv-inc-llp",
    categoryId: "cat-inc",
    code: "LLP_REG",
    name: "LLP & Partnership Formation",
    defaultFeeInr: 19500,
    order: 2,
    active: true,
  },
  {
    id: "srv-itr-corp",
    categoryId: "cat-itr",
    code: "ITR_CORP_ADV",
    name: "ITR & Corporate Tax Advisory",
    defaultFeeInr: 45000,
    order: 1,
    active: true,
  },
  {
    id: "srv-itr-audit",
    categoryId: "cat-itr",
    code: "TAX_AUDIT_44AB",
    name: "Statutory Tax Audit (44AB)",
    defaultFeeInr: 55000,
    order: 2,
    active: true,
  },
  {
    id: "srv-retainer-full",
    categoryId: "cat-retainer",
    code: "COMPLIANCE_RETAINER",
    name: "Bookkeeping & Compliance Retainer",
    defaultFeeInr: 60000,
    order: 1,
    active: true,
  },
  {
    id: "srv-tds-qtr",
    categoryId: "cat-tds",
    code: "TDS_PAYROLL_COMP",
    name: "TDS & Payroll Compliance",
    defaultFeeInr: 22000,
    order: 1,
    active: true,
  },
];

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
