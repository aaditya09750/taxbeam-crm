import { z } from "zod";
import { isValidGstinOrPan, isValidOptionalIsoDate, isValidPhoneNumber } from "../inputFilters";

export const leadFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Contact name must be at least 2 characters")
    .max(80, "Contact name is too long")
    .refine((v) => /[A-Za-z]/.test(v), "Contact name must contain letters"),
  businessName: z
    .string()
    .trim()
    .min(2, "Business / entity name is required")
    .max(120, "Business name is too long")
    .refine((v) => /[A-Za-z0-9]/.test(v), "Enter a valid business / entity name"),
  email: z.string().trim().email("Enter a valid email address").max(120, "Email address is too long"),
  phone: z
    .string()
    .trim()
    .refine((v) => /^\+?[\d\s-]+$/.test(v), "Phone number can contain only digits, spaces, -, and optional +")
    .refine((v) => isValidPhoneNumber(v), "Enter a valid 10–15 digit phone number"),
  categoryId: z.string().trim().optional(),
  serviceId: z.string().trim().optional(),
  serviceCategory: z.string().trim().min(2, "Select a Tax Service"),
  source: z.string().trim().min(2, "Select a Lead Source"),
  subSource: z.string().trim().optional(),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
  temperature: z.enum(["HOT", "WARM", "COLD"]),
  stageId: z.string().min(1, "Select a Pipeline Stage"),
  assignedToId: z.string().nullable().optional(),
  estimatedValueInr: z
    .number()
    .int("Estimated fee must be a whole number")
    .min(0, "Estimated fee cannot be negative")
    .max(100_000_000, "Estimated fee cannot exceed INR 10 Cr")
    .optional(),
  city: z
    .string()
    .trim()
    .max(60, "City cannot exceed 60 characters")
    .refine((v) => !v || !/^\d+$/.test(v), "City cannot be numbers only")
    .optional(),
  state: z
    .string()
    .trim()
    .max(60, "State cannot exceed 60 characters")
    .refine((v) => !v || !/^\d+$/.test(v), "State cannot be numbers only")
    .optional(),
  gstOrPanRef: z
    .string()
    .trim()
    .refine((v) => isValidGstinOrPan(v), "Enter a valid 10-char PAN or 15-char GSTIN")
    .optional(),
  tagsText: z.string().trim().max(200, "Tags cannot exceed 200 characters").optional(),
  expectedOnboardingDate: z
    .string()
    .trim()
    .refine((v) => isValidOptionalIsoDate(v), "Select a valid onboarding date")
    .optional(),
  notesSummary: z.string().trim().max(500, "Notes cannot exceed 500 characters"),
});

export const convertLeadSchema = z.object({
  gstOrPanRef: z
    .string()
    .trim()
    .refine((v) => isValidGstinOrPan(v), "Enter a valid 10-char PAN or 15-char GSTIN")
    .optional(),
  customerStageId: z.string().min(1, "Select initial customer stage"),
  portalEnabled: z.boolean(),
  temporaryPassword: z
    .string()
    .trim()
    .refine((v) => !v || v.length >= 6, "Password must be at least 6 characters")
    .optional(),
});

export const quickCatalogEntrySchema = z.object({
  name: z.string().trim().min(2, "Display name must be at least 2 characters").max(60, "Display name is too long"),
  code: z.string().trim().max(40, "Code is too long").optional(),
  defaultFeeInr: z
    .number()
    .int("Fee must be a whole number")
    .min(0, "Fee cannot be negative")
    .max(100_000_000, "Fee cannot exceed INR 10 Cr")
    .optional(),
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
export type QuickCatalogEntryValues = z.infer<typeof quickCatalogEntrySchema>;
export type LeadSourceFormValues = z.infer<typeof leadSourceSchema>;
export type LeadSubSourceFormValues = z.infer<typeof leadSubSourceSchema>;
export type ServiceCategoryFormValues = z.infer<typeof serviceCategorySchema>;
export type TaxServiceFormValues = z.infer<typeof taxServiceSchema>;
