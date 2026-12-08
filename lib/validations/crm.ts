import { z } from "zod";
import { isValidOptionalIsoDate, isValidPhoneNumber } from "../inputFilters";

export const callNotesSchema = z
  .object({
    outcome: z.enum([
      "INTERESTED",
      "CALLBACK_REQUESTED",
      "DOCUMENTS_PENDING",
      "NO_ANSWER",
      "NOT_INTERESTED",
      "RESOLVED",
    ]),
    notes: z.string().trim().min(2, "Please add short call remarks").max(1000, "Notes too long"),
    scheduleCallback: z.boolean(),
    callbackAt: z
      .string()
      .optional()
      .refine((v) => !v || isValidOptionalIsoDate(v), "Select a valid callback date & time"),
  })
  .superRefine((val, ctx) => {
    if (val.scheduleCallback && !val.callbackAt?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["callbackAt"],
        message: "Select callback date & time",
      });
    }
  });

export const taskFormSchema = z.object({
  title: z.string().trim().min(3, "Task title must be at least 3 characters").max(140, "Title is too long"),
  description: z.string().trim().max(600, "Description cannot exceed 600 characters").optional(),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
  dueDate: z
    .string()
    .min(1, "Deadline is required")
    .refine((v) => isValidOptionalIsoDate(v), "Select a valid deadline date & time"),
  entityType: z.enum(["LEAD", "CUSTOMER"]).nullable().optional(),
  entityId: z.string().nullable().optional(),
  assignedToId: z.string().min(1, "Assign a team member"),
});

export const followUpFormSchema = z.object({
  entityType: z.enum(["LEAD", "CUSTOMER"]),
  entityId: z.string().min(1, "Lead or customer is required"),
  scheduledAt: z
    .string()
    .min(1, "Date & time are required")
    .refine((v) => isValidOptionalIsoDate(v), "Select a valid follow-up date & time"),
  channelHint: z.enum(["CALL", "EMAIL", "MEETING"]),
  remarks: z.string().trim().min(2, "Follow-up remarks are required").max(500, "Remarks too long"),
  assignedToId: z.string().min(1, "Executive assignment is required"),
});

export const completeFollowUpSchema = z
  .object({
    outcomeNote: z.string().trim().min(2, "Enter outcome & client response").max(500, "Outcome note too long"),
    chainNext: z.boolean().optional(),
    nextScheduledAt: z
      .string()
      .optional()
      .refine((v) => !v || isValidOptionalIsoDate(v), "Select a valid next follow-up slot"),
    nextRemarks: z.string().trim().max(500, "Next follow-up remarks too long").optional(),
  })
  .superRefine((val, ctx) => {
    if (val.chainNext && !val.nextScheduledAt?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["nextScheduledAt"],
        message: "Select next follow-up date & time",
      });
    }
  });

export const rescheduleFollowUpSchema = z.object({
  nextScheduledAt: z
    .string()
    .min(1, "Select rescheduled date & time")
    .refine((v) => isValidOptionalIsoDate(v), "Selected date & time is invalid"),
});

export const updateFollowUpSchema = z.object({
  remarks: z.string().trim().min(2, "Remarks are required").max(500).optional(),
  channelHint: z.enum(["CALL", "EMAIL", "MEETING"]).optional(),
  assignedToId: z.string().min(1).optional(),
});

export const pipelineStageSchema = z.object({
  name: z.string().trim().min(2, "Stage name is required").max(50, "Stage name is too long"),
  scope: z.enum(["LEAD", "CUSTOMER"]),
  colorTone: z.enum(["lime", "forest", "positive", "warning", "danger", "neutral"]),
  notifyOnEntry: z.boolean(),
});

export const portalProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Name is too long")
    .refine((v) => /[A-Za-z]/.test(v), "Full name must include letters"),
  phone: z
    .string()
    .trim()
    .refine((v) => isValidPhoneNumber(v), "Enter a valid 10–15 digit phone number"),
});

export const customerStageUpdateSchema = z.object({
  customerStageId: z.string().min(1, "Select a customer delivery stage"),
  officialMessage: z.string().trim().max(1000, "Message cannot exceed 1000 characters").optional(),
});

export type CallNotesValues = z.infer<typeof callNotesSchema>;
export type TaskFormValues = z.infer<typeof taskFormSchema>;
export type FollowUpFormValues = z.infer<typeof followUpFormSchema>;
export type CompleteFollowUpValues = z.infer<typeof completeFollowUpSchema>;
export type RescheduleFollowUpValues = z.infer<typeof rescheduleFollowUpSchema>;
export type UpdateFollowUpValues = z.infer<typeof updateFollowUpSchema>;
export type PipelineStageValues = z.infer<typeof pipelineStageSchema>;
export type PortalProfileValues = z.infer<typeof portalProfileSchema>;
export type CustomerStageUpdateValues = z.infer<typeof customerStageUpdateSchema>;
