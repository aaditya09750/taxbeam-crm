"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { CALL_OUTCOME_OPTIONS } from "@/constants";
import { useLeadMutations } from "@/hooks";
import { callNotesSchema, type CallNotesValues } from "@/lib/validations";
import { useDialerStore, useSessionStore } from "@/stores";
import { Button, DateTimePicker, FormField, Modal, Select, Switch, Textarea } from "@/components/ui";

export function CallNotesModal() {
  const { activeCall, endCall } = useDialerStore();
  const { user } = useSessionStore();
  const { logCall, createFollowUp } = useLeadMutations();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    register,
    watch,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CallNotesValues>({
    resolver: zodResolver(callNotesSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: {
      outcome: "INTERESTED",
      notes: "",
      scheduleCallback: false,
      callbackAt: "",
    },
  });

  const scheduleCallbackEnabled = watch("scheduleCallback");

  if (!activeCall || !activeCall.notesOpen) return null;

  const durationSeconds = Math.max(12, Math.round((Date.now() - activeCall.startedAt) / 1000));

  const onSubmit = async (values: CallNotesValues) => {
    setSubmitError(null);
    try {
      await logCall.mutateAsync({
        provider: activeCall.provider,
        entityType: activeCall.entityType,
        entityId: activeCall.entityId,
        entityName: activeCall.entityName,
        phoneNumber: activeCall.phoneNumber,
        executiveId: user?.id ?? "",
        executiveName: user?.name ?? "Sales Executive",
        status: "COMPLETED",
        outcome: values.outcome,
        durationSeconds,
        notes: values.notes.trim(),
        recordingUrl: null,
      });

      if (values.scheduleCallback && values.callbackAt && activeCall.entityId) {
        await createFollowUp.mutateAsync({
          entityType: activeCall.entityType,
          entityId: activeCall.entityId,
          entityName: activeCall.entityName,
          phoneNumber: activeCall.phoneNumber,
          scheduledAt: new Date(values.callbackAt).toISOString(),
          remarks: values.notes.trim(),
          assignedToId: user?.id ?? "",
          assignedToName: user?.name ?? "Sales Executive",
          channelHint: "CALL",
        });
      }

      reset();
      endCall();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not log call notes.");
    }
  };

  return (
    <Modal
      open={activeCall.notesOpen}
      onClose={endCall}
      title={`Log Call Notes — ${activeCall.entityName}`}
      subtitle={`${activeCall.phoneNumber} • Save outcome & remarks cleanly to timeline`}
      size="md"
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {submitError && (
          <div className="rounded-[13px] border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
            {submitError}
          </div>
        )}

        <FormField label="Call Outcome" required error={errors.outcome?.message}>
          <Controller
            name="outcome"
            control={control}
            render={({ field }) => (
              <Select
                options={CALL_OUTCOME_OPTIONS}
                value={field.value}
                hasError={Boolean(errors.outcome)}
                onChange={field.onChange}
              />
            )}
          />
        </FormField>

        <FormField label="Call Notes & Remarks" required error={errors.notes?.message}>
          <Textarea
            maxLength={1000}
            placeholder="Summarize discussion, tax/GST requirement, or next step..."
            hasError={Boolean(errors.notes)}
            {...register("notes")}
          />
        </FormField>

        <Controller
          name="scheduleCallback"
          control={control}
          render={({ field }) => (
            <Switch
              checked={field.value}
              onChange={field.onChange}
              label="Schedule callback reminder in follow-up queue"
            />
          )}
        />

        {scheduleCallbackEnabled && (
          <FormField label="Callback Date & Time" required error={errors.callbackAt?.message}>
            <Controller
              name="callbackAt"
              control={control}
              render={({ field }) => (
                <DateTimePicker
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  minToday
                  hasError={Boolean(errors.callbackAt)}
                  placeholder="Pick callback date & time"
                />
              )}
            />
          </FormField>
        )}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={endCall} disabled={isSubmitting}>
            Discard
          </Button>
          <Button type="submit" variant="lime" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save Call Log"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
