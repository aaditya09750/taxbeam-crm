"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useCustomersQuery, useLeadMutations, useLeadsQuery, useUsersQuery } from "@/hooks";
import { taskFormSchema, type TaskFormValues } from "@/lib/validations";
import { useSessionStore } from "@/stores";
import type { EntityType } from "@/types";
import { Button, DateTimePicker, FormField, Input, Modal, Select, Textarea } from "@/components/ui";

interface CreateTaskModalProps {
  open: boolean;
  onClose: () => void;
  entityType?: EntityType | null;
  entityId?: string | null;
  entityName?: string | null;
}

export function CreateTaskModal({
  open,
  onClose,
  entityType = null,
  entityId = null,
  entityName = null,
}: CreateTaskModalProps) {
  const { data: users = [] } = useUsersQuery();
  const { data: leads = [] } = useLeadsQuery();
  const { data: customers = [] } = useCustomersQuery();
  const { user } = useSessionStore();
  const { createTask } = useLeadMutations();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [linkedRef, setLinkedRef] = useState<string>("");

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

  const teamOptions = useMemo(
    () =>
      activeStaff.map((u) => ({
        value: u.id,
        label: user && u.id === user.id ? `${u.name} (You)` : u.name,
      })),
    [activeStaff, user],
  );

  const recordOptions = useMemo(
    () => [
      { value: "", label: "Internal Compliance Task (Unlinked)" },
      ...leads.map((l) => ({ value: `LEAD:${l.id}`, label: `Lead • ${l.fullName} (${l.businessName})` })),
      ...customers.map((c) => ({ value: `CUSTOMER:${c.id}`, label: `Customer • ${c.fullName} (${c.businessName})` })),
    ],
    [leads, customers],
  );

  const {
    control,
    register,
    watch,
    setValue,
    handleSubmit,
    reset,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: {
      title: "",
      description: "",
      priority: "HIGH",
      dueDate: "",
      entityType,
      entityId,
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
    setLinkedRef(entityType && entityId ? `${entityType}:${entityId}` : "");
    reset({
      title: "",
      description: "",
      priority: "HIGH",
      dueDate: "",
      entityType,
      entityId,
      assignedToId: defaultOwnerId,
    });
  }, [open, entityType, entityId, defaultOwnerId, reset, clearErrors]);

  useEffect(() => {
    if (open && !watch("assignedToId") && defaultOwnerId) {
      setValue("assignedToId", defaultOwnerId);
    }
  }, [open, defaultOwnerId, setValue, watch]);

  const onSubmit = async (values: TaskFormValues) => {
    setSubmitError(null);
    const owner = activeStaff.find((u) => u.id === values.assignedToId);

    let resolvedType = entityType;
    let resolvedId = entityId;
    let resolvedName = entityName;
    if (!entityId && linkedRef) {
      const [kind, id] = linkedRef.split(":");
      if (kind === "LEAD") {
        const matched = leads.find((l) => l.id === id);
        if (matched) {
          resolvedType = "LEAD";
          resolvedId = matched.id;
          resolvedName = matched.fullName;
        }
      } else if (kind === "CUSTOMER") {
        const matched = customers.find((c) => c.id === id);
        if (matched) {
          resolvedType = "CUSTOMER";
          resolvedId = matched.id;
          resolvedName = matched.fullName;
        }
      }
    }

    try {
      await createTask.mutateAsync({
        title: values.title.trim(),
        description: (values.description ?? "").trim(),
        priority: values.priority,
        dueDate: new Date(values.dueDate).toISOString(),
        entityType: resolvedType,
        entityId: resolvedId,
        entityName: resolvedName,
        assignedToId: values.assignedToId,
        assignedToName: owner?.name ?? "Sales Executive",
        createdByName: user?.name ?? "Super Admin",
      });
      reset();
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not assign task. Verify fields and try again.");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={entityName ? `Create Task for ${entityName}` : "Create Team Task"}
      subtitle="Assign priority, deadline & link to lead or customer cleanly"
      size="md"
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {submitError && (
          <div className="rounded-[13px] border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
            {submitError}
          </div>
        )}

        <FormField label="Task Title" required error={errors.title?.message}>
          <Input
            maxLength={140}
            hasError={Boolean(errors.title)}
            placeholder="e.g. Send GST fee proposal & onboarding checklist"
            {...register("title")}
          />
        </FormField>

        {!entityId && (
          <FormField label="Link to Lead or Customer (Optional)">
            <Select
              value={linkedRef}
              onChange={(val) => {
                setLinkedRef(val);
                const [kind, id] = val.split(":");
                setValue("entityType", kind === "LEAD" || kind === "CUSTOMER" ? kind : null);
                setValue("entityId", id || null);
              }}
              options={recordOptions}
            />
          </FormField>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField label="Priority" error={errors.priority?.message}>
            <Controller
              name="priority"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  hasError={Boolean(errors.priority)}
                  onChange={field.onChange}
                  options={[
                    { value: "HIGH", label: "High Priority" },
                    { value: "MEDIUM", label: "Medium" },
                    { value: "LOW", label: "Low" },
                  ]}
                />
              )}
            />
          </FormField>

          <FormField label="Deadline" required error={errors.dueDate?.message}>
            <Controller
              name="dueDate"
              control={control}
              render={({ field }) => (
                <DateTimePicker
                  value={field.value}
                  onChange={field.onChange}
                  minToday
                  hasError={Boolean(errors.dueDate)}
                  placeholder="Select deadline date & time"
                />
              )}
            />
          </FormField>
        </div>

        <FormField label="Assign To" required error={errors.assignedToId?.message}>
          <Controller
            name="assignedToId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                hasError={Boolean(errors.assignedToId)}
                onChange={field.onChange}
                options={teamOptions}
              />
            )}
          />
        </FormField>

        <FormField label="Description" error={errors.description?.message}>
          <Textarea
            maxLength={600}
            hasError={Boolean(errors.description)}
            placeholder="Optional action instructions..."
            {...register("description")}
          />
        </FormField>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="lime" disabled={isSubmitting}>
            {isSubmitting ? "Assigning..." : "Assign Task"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
