import type { CallingProvider, CallOutcome, LeadSource, SelectOption } from "@/types";

export const CALLING_PROVIDER_LABELS: Record<CallingProvider, string> = {
  ZOOM_PHONE: "Zoom Phone",
  RINGCENTRAL: "RingCentral",
};

export const CALL_OUTCOME_OPTIONS: SelectOption[] = [
  { value: "INTERESTED", label: "Interested — Ready for Next Step" },
  { value: "CALLBACK_REQUESTED", label: "Callback Requested" },
  { value: "DOCUMENTS_PENDING", label: "Documents Pending" },
  { value: "NO_ANSWER", label: "No Answer / Busy" },
  { value: "NOT_INTERESTED", label: "Not Interested" },
  { value: "RESOLVED", label: "Query Resolved" },
];

export const LEAD_SOURCE_OPTIONS: { value: LeadSource; label: string }[] = [
  { value: "WEBSITE", label: "Website Inquiry" },
  { value: "REFERRAL", label: "Client Referral" },
  { value: "COLD_CALL", label: "Outbound Call" },
  { value: "PARTNER", label: "CA / Partner Network" },
  { value: "INBOUND_EMAIL", label: "Direct Email" },
  { value: "OTHER", label: "Other" },
];

export const TAX_SERVICE_CATEGORIES: SelectOption[] = [
  { value: "GST Registration & Filing", label: "GST Registration & Filing" },
  { value: "Company Incorporation", label: "Company Incorporation" },
  { value: "ITR & Corporate Tax Advisory", label: "ITR & Corporate Tax Advisory" },
  { value: "Bookkeeping & Compliance Retainer", label: "Bookkeeping & Compliance Retainer" },
  { value: "TDS & Payroll Compliance", label: "TDS & Payroll Compliance" },
];
