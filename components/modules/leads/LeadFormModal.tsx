"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { LEAD_SOURCE_OPTIONS, TAX_SERVICE_CATEGORIES } from "@/constants";
import { useLeadMutations, useLeadSuiteMutations, useStagesQuery, useUsersQuery } from "@/hooks";
import { leadFormSchema, type LeadFormValues } from "@/lib/validations";
import type { Lead } from "@/types";
import { Button, DateTimePicker, FormField, Input, Modal, Select, Textarea } from "@/components/ui";

interface LeadFormModalProps {
  open: boolean;
  onClose: () => void;
  editingLead?: Lead | null;
}

export function LeadFormModal({ open, onClose, editingLead = null }: LeadFormModalProps) {
  const { data: stages = [] } = useStagesQuery();
  const { data: users = [] } = useUsersQuery();
  const { createLead } = useLeadMutations();
  const { updateLead } = useLeadSuiteMutations();

  const leadStageOptions = stages.filter((s) => s.scope === "LEAD").map((s) => ({ value: s.id, label: s.name }));
  const execOptions = [
    { value: "", label: "Unassigned (Assign Later)" },
    ...users.filter((u) => u.active && u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name })),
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
      city: "",
      state: "",
      gstOrPanRef: "",
      tagsText: "",
      expectedOnboardingDate: "",
      notesSummary: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingLead) {
      reset({
        fullName: editingLead.fullName,
        businessName: editingLead.businessName,
        email: editingLead.email,
        phone: editingLead.phone,
        serviceCategory: editingLead.serviceCategory,
        source: editingLead.source,
        priority: editingLead.priority,
        temperature: editingLead.temperature,
        stageId: editingLead.stageId,
        assignedToId: editingLead.assignedToId ?? "",
        estimatedValueInr: editingLead.estimatedValueInr,
        city: editingLead.city ?? "",
        state: editingLead.state ?? "",
        gstOrPanRef: editingLead.gstOrPanRef ?? "",
        tagsText: editingLead.tags?.join(", ") ?? "",
        expectedOnboardingDate: editingLead.expectedOnboardingDate ?? "",
        notesSummary: editingLead.notesSummary,
      });
    } else {
      reset({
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
        city: "",
        state: "",
        gstOrPanRef: "",
        tagsText: "",
        expectedOnboardingDate: "",
        notesSummary: "",
      });
    }
  }, [open, editingLead, reset]);

  const onSubmit = async (values: LeadFormValues) => {
    if (editingLead) {
      await updateLead.mutateAsync({ id: editingLead.id, values });
    } else {
      await createLead.mutateAsync(values);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingLead ? `Edit Lead — ${editingLead.fullName}` : "Add New Tax Beam Lead"}
      subtitle="Capture client details, service category, tax ref, temperature & owner"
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
                <Select options={LEAD_SOURCE_OPTIONS} value={field.value} onChange={field.onChange} />
              )}
            />
          </FormField>
          <FormField label="Pipeline Stage">
            <Controller
              name="stageId"
              control={control}
              render={({ field }) => <Select options={leadStageOptions} value={field.value} onChange={field.onChange} />}
            />
          </FormField>
          <FormField label="Assign Sales Executive">
            <Controller
              name="assignedToId"
              control={control}
              render={({ field }) => (
                <Select options={execOptions} value={field.value ?? ""} onChange={field.onChange} />
              )}
            />
          </FormField>
          <FormField label="Lead Temperature">
            <Controller
              name="temperature"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: "HOT", label: "Hot Lead" },
                    { value: "WARM", label: "Warm Lead" },
                    { value: "COLD", label: "Cold Lead" },
                  ]}
                />
              )}
            />
          </FormField>
          <FormField label="Expected Onboarding Date">
            <Controller
              name="expectedOnboardingDate"
              control={control}
              render={({ field }) => (
                <DateTimePicker
                  mode="date"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  placeholder="Optional target onboarding date"
                />
              )}
            />
          </FormField>
          <FormField label="City / State">
            <Input placeholder="e.g. Pune, Maharashtra" {...register("city")} />
          </FormField>
          <FormField label="GSTIN / PAN (Optional)">
            <Input placeholder="e.g. 27AAACK9120L1Z1" {...register("gstOrPanRef")} />
          </FormField>
        </div>

        <FormField label="Tags (Comma separated)">
          <Input placeholder="e.g. Multi-State GST, Retainer" {...register("tagsText")} />
        </FormField>

        <FormField label="Initial Notes" error={errors.notesSummary?.message}>
          <Textarea
            placeholder="Requirement summary, expected package, or callback instruction..."
            {...register("notesSummary")}
          />
        </FormField>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="lime" disabled={isSubmitting}>
            {editingLead ? "Save Changes" : "Save Lead"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
