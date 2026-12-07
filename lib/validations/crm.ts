import { z } from "zod";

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
    notes: z.string().trim().min(2, "Please add short call remarks"),
    scheduleCallback: z.boolean(),
    callbackAt: z.string().optional(),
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
  title: z.string().trim().min(3, "Task title is required"),
  description: z.string().trim().max(600),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
  dueDate: z.string().min(1, "Deadline is required"),
  entityType: z.enum(["LEAD", "CUSTOMER"]).nullable(),
  entityId: z.string().nullable(),
  assignedToId: z.string().min(1, "Assign a team member"),
});

export const followUpFormSchema = z.object({
  entityType: z.enum(["LEAD", "CUSTOMER"]),
  entityId: z.string().min(1, "Lead or customer is required"),
  scheduledAt: z.string().min(1, "Date & time are required"),
  channelHint: z.enum(["CALL", "EMAIL", "MEETING"]),
  remarks: z.string().trim().min(2, "Follow-up remarks are required"),
  assignedToId: z.string().min(1, "Executive assignment is required"),
});

export const pipelineStageSchema = z.object({
  name: z.string().trim().min(2, "Stage name is required"),
  scope: z.enum(["LEAD", "CUSTOMER"]),
  colorTone: z.enum(["lime", "forest", "positive", "warning", "danger", "neutral"]),
  notifyOnEntry: z.boolean(),
});

export type CallNotesValues = z.infer<typeof callNotesSchema>;
export type TaskFormValues = z.infer<typeof taskFormSchema>;
export type FollowUpFormValues = z.infer<typeof followUpFormSchema>;
export type PipelineStageValues = z.infer<typeof pipelineStageSchema>;
