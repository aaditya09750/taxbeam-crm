"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useOperationsSuiteMutations } from "@/hooks";
import { completeFollowUpSchema, type CompleteFollowUpValues } from "@/lib/validations";
import type { FollowUpItem } from "@/types";
import {
  Button,
  DateTimePicker,
  FormField,
  Modal,
  Switch,
  Textarea,
} from "@/components/ui";

interface CompleteFollowUpModalProps {
  followUp: FollowUpItem | null;
  onClose: () => void;
}

export function CompleteFollowUpModal({ followUp, onClose }: CompleteFollowUpModalProps) {
  const { completeFollowUp } = useOperationsSuiteMutations();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    register,
    watch,
    handleSubmit,
    reset,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<CompleteFollowUpValues>({
    resolver: zodResolver(completeFollowUpSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: {
      outcomeNote: "",
      chainNext: false,
      nextScheduledAt: "",
      nextRemarks: "",
    },
  });

  const chainNext = Boolean(watch("chainNext"));

  useEffect(() => {
    if (!followUp) return;
    setSubmitError(null);
    clearErrors();
    reset({
      outcomeNote: "",
      chainNext: false,
      nextScheduledAt: "",
      nextRemarks: "",
    });
  }, [followUp, reset, clearErrors]);

  const onSubmit = async (values: CompleteFollowUpValues) => {
    if (!followUp) return;
    setSubmitError(null);
    try {
      await completeFollowUp.mutateAsync({
        followUpId: followUp.id,
        outcomeNote: values.outcomeNote.trim(),
        nextScheduledAt:
          values.chainNext && values.nextScheduledAt
            ? new Date(values.nextScheduledAt).toISOString()
            : undefined,
        nextRemarks: values.chainNext ? values.nextRemarks?.trim() : undefined,
      });
      reset();
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not complete follow-up.");
    }
  };

  return (
    <Modal
      open={Boolean(followUp)}
      onClose={onClose}
      title={followUp ? `Complete Follow-Up • ${followUp.entityName}` : "Complete Follow-Up"}
      subtitle={followUp ? `${followUp.phoneNumber} • Scheduled: ${followUp.remarks}` : ""}
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {submitError && (
          <div className="rounded-[13px] border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
            {submitError}
          </div>
        )}

        <FormField label="Outcome & Client Response" required error={errors.outcomeNote?.message}>
          <Textarea
            rows={3}
            maxLength={500}
            hasError={Boolean(errors.outcomeNote)}
            placeholder="e.g. Client shared ITR password & approved engagement fee..."
            {...register("outcomeNote")}
          />
        </FormField>

        <div className="rounded-2xl border border-line bg-surface-muted/50 p-3.5 space-y-3">
          <Controller
            name="chainNext"
            control={control}
            render={({ field }) => (
              <Switch
                checked={Boolean(field.value)}
                onChange={field.onChange}
                label="Schedule next follow-up immediately"
              />
            )}
          />

          {chainNext && (
            <div className="space-y-3 pt-1">
              <FormField label="Next Follow-Up Date & Time" required error={errors.nextScheduledAt?.message}>
                <Controller
                  name="nextScheduledAt"
                  control={control}
                  render={({ field }) => (
                    <DateTimePicker
                      mode="datetime"
                      value={field.value ?? ""}
                      onChange={field.onChange}
                      minToday
                      hasError={Boolean(errors.nextScheduledAt)}
                      placeholder="Pick next follow-up slot..."
                    />
                  )}
                />
              </FormField>
              <FormField label="Next Follow-Up Objective" error={errors.nextRemarks?.message}>
                <Textarea
                  rows={2}
                  maxLength={500}
                  hasError={Boolean(errors.nextRemarks)}
                  placeholder="e.g. Confirm GST GSTR-3B reconciliation confirmation..."
                  {...register("nextRemarks")}
                />
              </FormField>
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="lime" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Mark Completed"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
