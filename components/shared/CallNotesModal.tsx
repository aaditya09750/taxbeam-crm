"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { CALL_OUTCOME_OPTIONS } from "@/constants";
import { useLeadMutations } from "@/hooks";
import { callNotesSchema, type CallNotesValues } from "@/lib/validations";
import { useDialerStore, useSessionStore } from "@/stores";
import { Button, FormField, Modal, Select, Switch, Textarea } from "@/components/ui";

export function CallNotesModal() {
  const { activeCall, endCall } = useDialerStore();
  const { user } = useSessionStore();
  const { logCall } = useLeadMutations();

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CallNotesValues>({
    resolver: zodResolver(callNotesSchema),
    defaultValues: {
      outcome: "INTERESTED",
      notes: "",
      scheduleCallback: false,
      callbackAt: "",
    },
  });

  if (!activeCall || !activeCall.notesOpen) return null;

  const durationSeconds = Math.max(12, Math.round((Date.now() - activeCall.startedAt) / 1000));

  const onSubmit = async (values: CallNotesValues) => {
    await logCall.mutateAsync({
      provider: activeCall.provider,
      entityType: activeCall.entityType,
      entityId: activeCall.entityId,
      entityName: activeCall.entityName,
      phoneNumber: activeCall.phoneNumber,
      executiveId: user?.id ?? "usr-exec-1",
      executiveName: user?.name ?? "Sales Executive",
      status: "COMPLETED",
      outcome: values.outcome,
      durationSeconds,
      notes: values.notes,
      recordingUrl: null,
    });
    reset();
    endCall();
  };

  return (
    <Modal
      open={activeCall.notesOpen}
      onClose={endCall}
      title={`Log Call Notes — ${activeCall.entityName}`}
      subtitle={`${activeCall.phoneNumber} • Save outcome & remarks cleanly to timeline`}
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <FormField label="Call Outcome" required error={errors.outcome?.message}>
          <Controller
            name="outcome"
            control={control}
            render={({ field }) => (
              <Select options={CALL_OUTCOME_OPTIONS} value={field.value} onChange={field.onChange} />
            )}
          />
        </FormField>

        <FormField label="Call Notes & Remarks" required error={errors.notes?.message}>
          <Textarea
            placeholder="Summarize discussion, tax/GST requirement, or next step..."
            hasError={!!errors.notes}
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
              label="Mark callback reminder for follow-up queue"
            />
          )}
        />

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={endCall}>
            Discard
          </Button>
          <Button type="submit" variant="lime" disabled={isSubmitting}>
            Save Call Log
          </Button>
        </div>
      </form>
    </Modal>
  );
}
