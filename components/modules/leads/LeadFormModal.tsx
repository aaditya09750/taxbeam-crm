"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { LEAD_SOURCE_OPTIONS, TAX_SERVICE_CATEGORIES } from "@/constants";
import { useLeadMutations, useStagesQuery, useUsersQuery } from "@/hooks";
import { leadFormSchema, type LeadFormValues } from "@/lib/validations";
import { Button, FormField, Input, Modal, Select, Textarea } from "@/components/ui";

export function LeadFormModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: stages = [] } = useStagesQuery();
  const { data: users = [] } = useUsersQuery();
  const { createLead } = useLeadMutations();

  const leadStageOptions = stages.filter((s) => s.scope === "LEAD").map((s) => ({ value: s.id, label: s.name }));

  const execOptions = [
    { value: "", label: "Unassigned (Assign Later)" },
    ...users.filter((u) => u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name })),
  ];

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: {
      fullName: "",
      businessName: "",
      email: "",
      phone: "",
      serviceCategory: TAX_SERVICE_CATEGORIES[0].value,
      source: "WEBSITE",
      priority: "HIGH",
      temperature: "HOT",
      stageId: leadStageOptions[0]?.value ?? "stg-lead-new",
      assignedToId: "usr-exec-1",
      notesSummary: "",
    },
  });

  const onSubmit = async (values: LeadFormValues) => {
    await createLead.mutateAsync(values);
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add New Tax Beam Lead"
      subtitle="Capture client details, service category, priority & owner"
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField label="Contact Name" required error={errors.fullName?.message}>
            <Input placeholder="e.g. Rohan Kulkarni" hasError={!!errors.fullName} {...register("fullName")} />
          </FormField>
          <FormField label="Business / Entity Name" required error={errors.businessName?.message}>
            <Input
              placeholder="e.g. Kulkarni Logistics LLP"
              hasError={!!errors.businessName}
              {...register("businessName")}
            />
          </FormField>
          <FormField label="Email Address" required error={errors.email?.message}>
            <Input type="email" placeholder="rohan@company.in" hasError={!!errors.email} {...register("email")} />
          </FormField>
          <FormField label="Phone Number" required error={errors.phone?.message}>
            <Input placeholder="+91 98111 45210" hasError={!!errors.phone} {...register("phone")} />
          </FormField>
          <FormField label="Tax Service Category" error={errors.serviceCategory?.message}>
            <Controller
              name="serviceCategory"
              control={control}
              render={({ field }) => (
                <Select options={TAX_SERVICE_CATEGORIES} value={field.value} onChange={field.onChange} />
              )}
            />
          </FormField>
          <FormField label="Lead Source" error={errors.source?.message}>
            <Controller
              name="source"
              control={control}
              render={({ field }) => (
                <Select
                  options={LEAD_SOURCE_OPTIONS.map((s) => ({ value: s.value, label: s.label }))}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </FormField>
          <FormField label="Pipeline Stage" error={errors.stageId?.message}>
            <Controller
              name="stageId"
              control={control}
              render={({ field }) => (
                <Select options={leadStageOptions} value={field.value} onChange={field.onChange} />
              )}
            />
          </FormField>
          <FormField label="Assign Sales Executive" error={errors.assignedToId?.message}>
            <Controller
              name="assignedToId"
              control={control}
              render={({ field }) => (
                <Select options={execOptions} value={field.value ?? ""} onChange={field.onChange} />
              )}
            />
          </FormField>
        </div>

        <FormField label="Initial Notes" error={errors.notesSummary?.message}>
          <Textarea placeholder="Requirement summary, expected package, or notes..." {...register("notesSummary")} />
        </FormField>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="lime" disabled={isSubmitting}>
            Save Lead
          </Button>
        </div>
      </form>
    </Modal>
  );
}
