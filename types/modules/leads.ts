import type { PriorityLevel } from "../core/common";

export type LeadSource = "WEBSITE" | "REFERRAL" | "COLD_CALL" | "PARTNER" | "INBOUND_EMAIL" | "OTHER";

export type LeadTemperature = "HOT" | "WARM" | "COLD";

export interface Lead {
  id: string;
  leadCode: string;
  fullName: string;
  businessName: string;
  email: string;
  phone: string;
  serviceCategory: string;
  source: LeadSource;
  priority: PriorityLevel;
  temperature: LeadTemperature;
  stageId: string;
  assignedToId: string | null;
  assignedToName: string | null;
  estimatedValueInr?: number;
  notesSummary: string;
  lastCallAt: string | null;
  nextFollowUpAt: string | null;
  convertedCustomerId: string | null;
  createdAt: string;
  updatedAt: string;
}
