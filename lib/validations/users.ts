import { z } from "zod";
import { isValidPhoneNumber } from "../inputFilters";

export const userFormSchema = z.object({
  name: z.string().trim().min(2, "Full name is required"),
  email: z.string().trim().email("Valid email address is required"),
  phone: z
    .string()
    .trim()
    .refine((v) => isValidPhoneNumber(v), "Valid 10–15 digit phone number is required"),
  role: z.enum(["SUPER_ADMIN", "SALES_EXECUTIVE", "CUSTOMER"]),
});

export const revokeUserSchema = z.object({
  reason: z.string().trim().min(4, "Provide a brief revocation reason"),
});

export const brandSettingsSchema = z.object({
  companyName: z.string().trim().min(2, "Company name is required"),
  portalSubtitle: z.string().trim().min(2, "Portal subtitle is required"),
  customDomain: z.string().trim().min(3, "Custom domain is required"),
  pwaEnabled: z.boolean(),
});

export type UserFormValues = z.infer<typeof userFormSchema>;
export type RevokeUserValues = z.infer<typeof revokeUserSchema>;
export type BrandSettingsValues = z.infer<typeof brandSettingsSchema>;
