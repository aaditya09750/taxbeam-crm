import { z } from "zod";

export const leadFormSchema = z.object({
  fullName: z.string().trim().min(2, "Contact name is required"),
  businessName: z.string().trim().min(2, "Business / company name is required"),
  email: z.string().trim().email("Valid email address is required"),
  phone: z.string().trim().min(8, "Valid phone number is required"),
  categoryId: z.string().trim().optional(),
  serviceId: z.string().trim().optional(),
  serviceCategory: z.string().trim().min(2, "Service category is required"),
  source: z.string().trim().min(2, "Lead source is required"),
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

export const leadSubSourceSchema = z.object({
  sourceCode: z.string().trim().min(2, "Parent source is required"),
  name: z.string().trim().min(2, "Sub-source name is required"),
  code: z.string().trim().min(2, "Sub-source code is required"),
});

export const serviceCategorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required"),
  code: z.string().trim().min(2, "Category code is required"),
  description: z.string().trim().optional(),
});

export const taxServiceSchema = z.object({
  categoryId: z.string().trim().min(1, "Select parent category"),
  name: z.string().trim().min(2, "Service name is required"),
  code: z.string().trim().min(2, "Service code is required"),
  defaultFeeInr: z.number().nonnegative("Fee must be non-negative"),
});

export type LeadFormValues = z.infer<typeof leadFormSchema>;
export type ConvertLeadValues = z.infer<typeof convertLeadSchema>;
export type LeadSourceFormValues = z.infer<typeof leadSourceSchema>;
export type LeadSubSourceFormValues = z.infer<typeof leadSubSourceSchema>;
export type ServiceCategoryFormValues = z.infer<typeof serviceCategorySchema>;
export type TaxServiceFormValues = z.infer<typeof taxServiceSchema>;
