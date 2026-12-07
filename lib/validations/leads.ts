import { z } from "zod";

export const leadFormSchema = z.object({
  fullName: z.string().trim().min(2, "Contact name is required"),
  businessName: z.string().trim().min(2, "Business / company name is required"),
  email: z.string().trim().email("Valid email address is required"),
  phone: z.string().trim().min(8, "Valid phone number is required"),
  serviceCategory: z.string().trim().min(2, "Service category is required"),
  source: z.enum(["WEBSITE", "REFERRAL", "COLD_CALL", "PARTNER", "INBOUND_EMAIL", "OTHER"]),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
  temperature: z.enum(["HOT", "WARM", "COLD"]),
  stageId: z.string().min(1, "Pipeline stage is required"),
  assignedToId: z.string().nullable().optional(),
  estimatedValueInr: z.number().nonnegative().optional(),
  notesSummary: z.string().trim().max(500),
});

export type LeadFormValues = z.infer<typeof leadFormSchema>;
