"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import {
  useLeadMutations,
  useLeadSourcesQuery,
  useLeadSuiteMutations,
  useStagesQuery,
  useTaxServicesQuery,
  useUsersQuery,
} from "@/hooks";
import { leadFormSchema, type LeadFormValues } from "@/lib/validations";
import type { Lead } from "@/types";
import { LeadCatalogFields } from "@/components/modules/leads";
import { Button, DateTimePicker, FormField, Input, Modal, Select, Textarea } from "@/components/ui";

interface LeadFormModalProps {
  open: boolean;
  onClose: () => void;
  editingLead?: Lead | null;
}

export function LeadFormModal({ open, onClose, editingLead = null }: LeadFormModalProps) {
  const { data: stages = [] } = useStagesQuery();
  const { data: users = [] } = useUsersQuery();
  const { data: services = [] } = useTaxServicesQuery();
  const { data: sources = [] } = useLeadSourcesQuery();
  const { createLead } = useLeadMutations();
  const { updateLead } = useLeadSuiteMutations();

  const defaultStageId = stages.find((s) => s.scope === "LEAD")?.id ?? "";
  const defaultService = services.find((s) => s.active) ?? services[0];
  const defaultSourceCode = sources.find((s) => s.active)?.code ?? "WEBSITE";
  const firstActiveExecId = users.find((u) => u.active && u.role !== "CUSTOMER")?.id ?? "";

  const execOptions = [
    { value: "", label: "Unassigned (Assign Later)" },
    ...users.filter((u) => u.active && u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name })),
  ];

  const {
    control,
    register,
    watch,
    setValue,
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
      categoryId: defaultService?.categoryId ?? "",
      serviceId: defaultService?.id ?? "",
      serviceCategory: defaultService?.name ?? "GST Registration & Filing",
      source: defaultSourceCode,
      subSource: "",
      priority: "HIGH",
      temperature: "HOT",
      stageId: defaultStageId,
      assignedToId: firstActiveExecId,
      estimatedValueInr: defaultService?.defaultFeeInr ?? 18000,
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
      const matchedSrv = services.find((s) => s.name === editingLead.serviceCategory);
      reset({
        fullName: editingLead.fullName,
        businessName: editingLead.businessName,
        email: editingLead.email,
        phone: editingLead.phone,
        categoryId: editingLead.categoryId ?? matchedSrv?.categoryId ?? "",
        serviceId: editingLead.serviceId ?? matchedSrv?.id ?? "",
        serviceCategory: editingLead.serviceCategory,
        source: editingLead.source,
        subSource: editingLead.subSource ?? "",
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
        categoryId: defaultService?.categoryId ?? "",
        serviceId: defaultService?.id ?? "",
        serviceCategory: defaultService?.name ?? "GST Registration & Filing",
        source: defaultSourceCode,
        subSource: "",
        priority: "HIGH",
        temperature: "HOT",
        stageId: defaultStageId,
        assignedToId: firstActiveExecId,
        estimatedValueInr: defaultService?.defaultFeeInr ?? 18000,
        city: "",
        state: "",
        gstOrPanRef: "",
        tagsText: "",
        expectedOnboardingDate: "",
        notesSummary: "",
      });
    }
  }, [open, editingLead, reset]);

  useEffect(() => {
    if (!open || editingLead) return;
    if (!watch("stageId") && defaultStageId) setValue("stageId", defaultStageId);
    if (!watch("assignedToId") && firstActiveExecId) setValue("assignedToId", firstActiveExecId);
    if (!watch("serviceId") && defaultService) {
      setValue("categoryId", defaultService.categoryId);
      setValue("serviceId", defaultService.id);
      setValue("serviceCategory", defaultService.name);
      setValue("estimatedValueInr", defaultService.defaultFeeInr);
    }
  }, [open, editingLead, defaultStageId, firstActiveExecId, defaultService, setValue, watch]);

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
      subtitle="Dynamic categories, services, sources, sub-sources, temperature & owner"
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

          <LeadCatalogFields
            control={control}
            watch={watch}
            setValue={setValue}
            errors={errors}
          />

          <FormField label="Estimated Fee (INR)">
            <Input
              type="number"
              className="tabular-metrics"
              placeholder="25000"
              {...register("estimatedValueInr", { valueAsNumber: true })}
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
