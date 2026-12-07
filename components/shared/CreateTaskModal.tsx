"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useLeadMutations, useUsersQuery } from "@/hooks";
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
  const { user } = useSessionStore();
  const { createTask } = useLeadMutations();
  const teamOptions = users.filter((u) => u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name }));

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "HIGH",
      dueDate: "",
      entityType,
      entityId,
      assignedToId: teamOptions[0]?.value ?? "usr-exec-1",
    },
  });

  const onSubmit = async (values: TaskFormValues) => {
    const owner = users.find((u) => u.id === values.assignedToId);
    await createTask.mutateAsync({
      title: values.title,
      description: values.description,
      priority: values.priority,
      dueDate: new Date(values.dueDate).toISOString(),
      entityType,
      entityId,
      entityName,
      assignedToId: values.assignedToId,
      assignedToName: owner?.name ?? "Sales Executive",
      createdByName: user?.name ?? "Super Admin",
    });
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={entityName ? `Create Task for ${entityName}` : "Create Team Task"}
      subtitle="Assign priority, deadline & link to lead or customer cleanly"
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <FormField label="Task Title" required error={errors.title?.message}>
          <Input placeholder="e.g. Send GST fee proposal & onboarding checklist" {...register("title")} />
        </FormField>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField label="Priority" error={errors.priority?.message}>
            <Controller
              name="priority"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value}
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
                  hasError={!!errors.dueDate}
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
            render={({ field }) => <Select value={field.value} onChange={field.onChange} options={teamOptions} />}
          />
        </FormField>

        <FormField label="Description" error={errors.description?.message}>
          <Textarea placeholder="Optional action instructions..." {...register("description")} />
        </FormField>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="lime" disabled={isSubmitting}>
            Assign Task
          </Button>
        </div>
      </form>
    </Modal>
  );
}
