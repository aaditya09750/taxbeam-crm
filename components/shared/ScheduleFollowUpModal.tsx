"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useCustomersQuery, useLeadMutations, useLeadsQuery, useUsersQuery } from "@/hooks";
import { followUpFormSchema, type FollowUpFormValues } from "@/lib/validations";
import { useSessionStore } from "@/stores";
import type { EntityType } from "@/types";
import { Button, DateTimePicker, FormField, Modal, Select, Textarea } from "@/components/ui";

interface ScheduleFollowUpModalProps {
  open: boolean;
  onClose: () => void;
  entityType?: EntityType;
  entityId?: string;
  entityName?: string;
  phoneNumber?: string;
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
  const { data: leads = [] } = useLeadsQuery();
  const { data: customers = [] } = useCustomersQuery();
  const { user } = useSessionStore();
  const { createFollowUp } = useLeadMutations();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const activeStaff = useMemo(
    () => users.filter((u) => u.active && u.role !== "CUSTOMER"),
    [users],
  );

  const defaultOwnerId = useMemo(() => {
    if (user && user.role !== "CUSTOMER") {
      const matched = activeStaff.find((u) => u.id === user.id || u.email === user.email);
      if (matched) return matched.id;
    }
    return activeStaff[0]?.id ?? "";
  }, [activeStaff, user]);

  const execOptions = useMemo(
    () =>
      activeStaff.map((u) => ({
        value: u.id,
        label: user && u.id === user.id ? `${u.name} (You)` : u.name,
      })),
    [activeStaff, user],
  );

  const selectableTargets = useMemo(() => {
    const items = [
      ...leads.map((l) => ({
        key: `LEAD:${l.id}`,
        entityType: "LEAD" as const,
        entityId: l.id,
        entityName: l.fullName,
        phoneNumber: l.phone,
        label: `Lead • ${l.fullName} (${l.phone})`,
      })),
      ...customers.map((c) => ({
        key: `CUSTOMER:${c.id}`,
        entityType: "CUSTOMER" as const,
        entityId: c.id,
        entityName: c.fullName,
        phoneNumber: c.phone,
        label: `Customer • ${c.fullName} (${c.phone})`,
      })),
    ];
    return items;
  }, [leads, customers]);

  const initialKey = entityType && entityId ? `${entityType}:${entityId}` : selectableTargets[0]?.key ?? "";
  const [selectedKey, setSelectedKey] = useState(initialKey);

  const {
    control,
    register,
    watch,
    setValue,
    handleSubmit,
    reset,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<FollowUpFormValues>({
    resolver: zodResolver(followUpFormSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: {
      entityType: entityType ?? "LEAD",
      entityId: entityId ?? "",
      scheduledAt: "",
      channelHint: "CALL",
      remarks: "",
      assignedToId: defaultOwnerId,
    },
  });

  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    setSubmitError(null);
    clearErrors();
    const defaultTarget =
      entityType && entityId ? null : selectableTargets[0];
    setSelectedKey(
      entityType && entityId ? `${entityType}:${entityId}` : defaultTarget?.key ?? "",
    );

    reset({
      entityType: entityType ?? defaultTarget?.entityType ?? "LEAD",
      entityId: entityId ?? defaultTarget?.entityId ?? "",
      scheduledAt: "",
      channelHint: "CALL",
      remarks: "",
      assignedToId: defaultOwnerId,
    });
  }, [open, entityType, entityId, selectableTargets, defaultOwnerId, reset, clearErrors]);

  useEffect(() => {
    if (!open) return;
    if (!watch("assignedToId") && defaultOwnerId) {
      setValue("assignedToId", defaultOwnerId);
    }
    if (!entityId && !watch("entityId") && selectableTargets[0]) {
      setSelectedKey(selectableTargets[0].key);
      setValue("entityType", selectableTargets[0].entityType);
      setValue("entityId", selectableTargets[0].entityId);
    }
  }, [open, entityId, defaultOwnerId, selectableTargets, setValue, watch]);

  const resolvedTarget = useMemo(() => {
    if (entityType && entityId && entityName && phoneNumber) {
      return { entityType, entityId, entityName, phoneNumber };
    }
    return selectableTargets.find((t) => t.key === selectedKey) ?? null;
  }, [entityType, entityId, entityName, phoneNumber, selectableTargets, selectedKey]);

  const onSubmit = async (values: FollowUpFormValues) => {
    if (!resolvedTarget) {
      setSubmitError("Select a Lead or Customer for this follow-up.");
      return;
    }
    setSubmitError(null);
    const owner = activeStaff.find((u) => u.id === values.assignedToId);

    try {
      await createFollowUp.mutateAsync({
        entityType: resolvedTarget.entityType,
        entityId: resolvedTarget.entityId,
        entityName: resolvedTarget.entityName,
        phoneNumber: resolvedTarget.phoneNumber,
        scheduledAt: new Date(values.scheduledAt).toISOString(),
        remarks: values.remarks.trim(),
        assignedToId: values.assignedToId,
        assignedToName: owner?.name ?? "Sales Executive",
        channelHint: values.channelHint,
      });
      reset();
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not schedule follow-up.");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={resolvedTarget ? `Schedule Follow-Up — ${resolvedTarget.entityName}` : "Schedule Client Follow-Up"}
      subtitle={
        resolvedTarget
          ? `${resolvedTarget.entityType === "LEAD" ? "Lead" : "Customer"} • ${resolvedTarget.phoneNumber}`
          : "Select a lead or customer and set callback date & channel"
      }
      size="md"
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {submitError && (
          <div className="rounded-[13px] border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
            {submitError}
          </div>
        )}

        {!entityId && (
          <FormField label="Lead or Customer" required error={errors.entityId?.message}>
            <Select
              value={selectedKey}
              hasError={Boolean(errors.entityId)}
              placeholder="Select target record..."
              onChange={(key) => {
                setSelectedKey(key);
                const match = selectableTargets.find((t) => t.key === key);
                if (match) {
                  setValue("entityType", match.entityType, { shouldValidate: true });
                  setValue("entityId", match.entityId, { shouldValidate: true });
                }
              }}
              options={selectableTargets.map((t) => ({ value: t.key, label: t.label }))}
            />
          </FormField>
        )}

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
                  hasError={Boolean(errors.scheduledAt)}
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
                  hasError={Boolean(errors.channelHint)}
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
            render={({ field }) => (
              <Select
                value={field.value}
                hasError={Boolean(errors.assignedToId)}
                onChange={field.onChange}
                options={execOptions}
              />
            )}
          />
        </FormField>

        <FormField label="Follow-Up Remarks" required error={errors.remarks?.message}>
          <Textarea
            maxLength={500}
            hasError={Boolean(errors.remarks)}
            placeholder="What needs to be confirmed on this follow-up?"
            {...register("remarks")}
          />
        </FormField>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="lime" disabled={isSubmitting}>
            {isSubmitting ? "Scheduling..." : "Schedule Follow-Up"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
