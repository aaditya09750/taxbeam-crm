"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useLeadMutations, useUsersQuery } from "@/hooks";
import { followUpFormSchema, type FollowUpFormValues } from "@/lib/validations";
import type { EntityType } from "@/types";
import { Button, DateTimePicker, FormField, Modal, Select, Textarea } from "@/components/ui";

interface ScheduleFollowUpModalProps {
  open: boolean;
  onClose: () => void;
  entityType: EntityType;
  entityId: string;
  entityName: string;
  phoneNumber: string;
}

export function ScheduleFollowUpModal({
  open,
  onClose,
  entityType,
  entityId,
  entityName,
  phoneNumber,
}: ScheduleFollowUpModalProps) {
  const { data: users = [] } = useUsersQuery();
  const { createFollowUp } = useLeadMutations();
  const execOptions = users.filter((u) => u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name }));

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FollowUpFormValues>({
    resolver: zodResolver(followUpFormSchema),
    defaultValues: {
      entityType,
      entityId,
      scheduledAt: "",
      channelHint: "CALL",
      remarks: "",
      assignedToId: execOptions[0]?.value ?? "usr-exec-1",
    },
  });

  const onSubmit = async (values: FollowUpFormValues) => {
    const owner = users.find((u) => u.id === values.assignedToId);
    await createFollowUp.mutateAsync({
      entityType,
      entityId,
      entityName,
      phoneNumber,
      scheduledAt: new Date(values.scheduledAt).toISOString(),
      remarks: values.remarks,
      assignedToId: values.assignedToId,
      assignedToName: owner?.name ?? "Sales Executive",
      channelHint: values.channelHint,
    });
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Schedule Follow-Up — ${entityName}`}
      subtitle={`${entityType === "LEAD" ? "Lead" : "Customer"} • ${phoneNumber}`}
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField label="Date & Time" required error={errors.scheduledAt?.message}>
            <Controller
              name="scheduledAt"
              control={control}
              render={({ field }) => (
                <DateTimePicker
                  value={field.value}
                  onChange={field.onChange}
                  minToday
                  hasError={!!errors.scheduledAt}
                  placeholder="Select follow-up date & time"
                />
              )}
            />
          </FormField>

          <FormField label="Channel" error={errors.channelHint?.message}>
            <Controller
              name="channelHint"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: "CALL", label: "Phone Call (Click-to-Call)" },
                    { value: "EMAIL", label: "Email Follow-Up" },
                    { value: "MEETING", label: "Consultation Meeting" },
                  ]}
                />
              )}
            />
          </FormField>
        </div>

        <FormField label="Assigned To" required error={errors.assignedToId?.message}>
          <Controller
            name="assignedToId"
            control={control}
            render={({ field }) => <Select value={field.value} onChange={field.onChange} options={execOptions} />}
          />
        </FormField>

        <FormField label="Follow-Up Remarks" required error={errors.remarks?.message}>
          <Textarea placeholder="What needs to be confirmed on this follow-up?" {...register("remarks")} />
        </FormField>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="lime" disabled={isSubmitting}>
            Schedule Follow-Up
          </Button>
        </div>
      </form>
    </Modal>
  );
}
