import type {
  CallingProvider,
  CallTrendPeriod,
  CallTrendPoint,
  LeadSource,
  SelectOption,
} from "@/types";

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

export const DEFAULT_WEEKLY_CALL_TREND: { day: string; calls: number; connected: number }[] = [
  { day: "Mon", calls: 14, connected: 10 },
  { day: "Tue", calls: 19, connected: 14 },
  { day: "Wed", calls: 17, connected: 12 },
  { day: "Thu", calls: 24, connected: 18 },
  { day: "Fri", calls: 21, connected: 16 },
  { day: "Sat", calls: 11, connected: 8 },
];

export const DEFAULT_CALL_TRENDS: Record<CallTrendPeriod, CallTrendPoint[]> = {
  "24h": [
    { label: "9 AM", calls: 3, connected: 2 },
    { label: "11 AM", calls: 6, connected: 5 },
    { label: "1 PM", calls: 4, connected: 3 },
    { label: "3 PM", calls: 8, connected: 6 },
    { label: "5 PM", calls: 5, connected: 4 },
    { label: "7 PM", calls: 2, connected: 1 },
  ],
  "7d": DEFAULT_WEEKLY_CALL_TREND.map((d) => ({ label: d.day, calls: d.calls, connected: d.connected })),
  "30d": [
    { label: "Week 1", calls: 78, connected: 52 },
    { label: "Week 2", calls: 94, connected: 68 },
    { label: "Week 3", calls: 89, connected: 63 },
    { label: "Week 4", calls: 106, connected: 78 },
  ],
};
