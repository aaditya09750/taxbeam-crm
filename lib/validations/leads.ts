import { z } from "zod";

export const leadFormSchema = z.object({
  fullName: z.string().trim().min(2, "Contact name is required"),
  businessName: z.string().trim().min(2, "Business / company name is required"),
  email: z.string().trim().email("Valid email address is required"),
  phone: z.string().trim().min(8, "Valid phone number is required"),
  serviceCategory: z.string().trim().min(2, "Service category is required"),
  source: z.enum(["WEBSITE", "REFERRAL", "COLD_CALL", "PARTNER", "INBOUND_EMAIL", "OTHER"]),
  subSource: z.string().trim().optional(),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
  temperature: z.enum(["HOT", "WARM", "COLD"]),
  stageId: z.string().min(1, "Pipeline stage is required"),
  assignedToId: z.string().nullable().optional(),
  estimatedValueInr: z.number().nonnegative().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().optional(),
  gstOrPanRef: z.string().trim().optional(),
  tagsText: z.string().trim().optional(),
  expectedOnboardingDate: z.string().optional(),
  notesSummary: z.string().trim().max(500),
});

export const convertLeadSchema = z.object({
  gstOrPanRef: z.string().trim().optional(),
  customerStageId: z.string().min(1, "Select initial customer stage"),
  portalEnabled: z.boolean(),
  temporaryPassword: z.string().trim().min(6, "At least 6 characters").optional(),
});

export const leadSourceSchema = z.object({
  name: z.string().trim().min(2, "Source name is required"),
  code: z.string().trim().min(2, "Source code is required"),
  colorHex: z.string().trim().min(4),
});

export type LeadFormValues = z.infer<typeof leadFormSchema>;
export type ConvertLeadValues = z.infer<typeof convertLeadSchema>;
export type LeadSourceFormValues = z.infer<typeof leadSourceSchema>;
