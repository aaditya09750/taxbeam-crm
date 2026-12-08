import type { PriorityLevel } from "../core/common";

export type LeadSource = string;

export type LeadTemperature = "HOT" | "WARM" | "COLD";

export interface Lead {
  id: string;
  leadCode: string;
  fullName: string;
  businessName: string;
  email: string;
  phone: string;
  categoryId?: string;
  serviceId?: string;
  serviceCategory: string;
  source: LeadSource;
  subSource?: string;
  priority: PriorityLevel;
  temperature: LeadTemperature;
  leadScore?: number;
  tags?: string[];
  city?: string;
  state?: string;
  gstOrPanRef?: string;
  expectedOnboardingDate?: string | null;
  stageId: string;
  assignedToId: string | null;
  assignedToName: string | null;
  estimatedValueInr?: number;
  notesSummary: string;
  lastCallAt: string | null;
  nextFollowUpAt: string | null;
  convertedCustomerId: string | null;
  mergedIntoLeadId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LeadSourceConfig {
  id: string;
  code: string;
  name: string;
  colorHex: string;
  active: boolean;
}

export interface LeadSubSourceConfig {
  id: string;
  sourceCode: string;
  code: string;
  name: string;
  active: boolean;
}

export interface ServiceCategoryConfig {
  id: string;
  code: string;
  name: string;
  description?: string;
  order: number;
  active: boolean;
}

export interface TaxServiceConfig {
  id: string;
  categoryId: string;
  code: string;
  name: string;
  defaultFeeInr: number;
  order: number;
  active: boolean;
}

export interface SavedLeadView {
  id: string;
  name: string;
  quickFilter: string;
  stageFilter: string;
  sourceFilter: string;
  temperatureFilter: string;
}

export interface LeadAttachment {
  id: string;
  leadId: string;
  name: string;
  category: "KYC" | "GST_CERT" | "PROPOSAL" | "BANK_STATEMENT" | "OTHER";
  sizeLabel: string;
  uploadedByName: string;
  uploadedAt: string;
}

export interface LeadConversionResult {
  customerId: string;
  customerCode: string;
  portalEmail: string;
  temporaryPassword: string;
}
