"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { APP_ROUTES } from "@/constants";
import {
  useLeadMutations,
  useLeadSourcesQuery,
  useStagesQuery,
  useTaxServicesQuery,
  useUsersQuery,
} from "@/hooks";
import { leadFormSchema, type LeadFormValues } from "@/lib/validations";
import { LeadCatalogFields } from "@/components/modules/leads";
import { Button, DateTimePicker, FormField, Icon, Input, Select, Textarea } from "@/components/ui";

export function LeadCreateContent() {
  const router = useRouter();
  const { data: stages = [] } = useStagesQuery();
  const { data: users = [] } = useUsersQuery();
  const { data: services = [] } = useTaxServicesQuery();
  const { data: sources = [] } = useLeadSourcesQuery();
  const { createLead } = useLeadMutations();

  const defaultStageId = stages.find((s) => s.scope === "LEAD")?.id ?? "";
  const defaultService = services.find((s) => s.active) ?? services[0];
  const defaultSourceCode = sources.find((s) => s.active)?.code ?? "WEBSITE";
  const firstActiveExecId = users.find((u) => u.active && u.role !== "CUSTOMER")?.id ?? "";

  const execOptions = [
    { value: "", label: "Unassigned (Orphan Queue)" },
    ...users.filter((u) => u.active && u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name })),
  ];

  const {
    control,
    register,
    watch,
    setValue,
    handleSubmit,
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
    if (!watch("stageId") && defaultStageId) {
      setValue("stageId", defaultStageId);
    }
    if (!watch("assignedToId") && firstActiveExecId) {
      setValue("assignedToId", firstActiveExecId);
    }
    if (!watch("serviceId") && defaultService) {
      setValue("categoryId", defaultService.categoryId);
      setValue("serviceId", defaultService.id);
      setValue("serviceCategory", defaultService.name);
      setValue("estimatedValueInr", defaultService.defaultFeeInr);
    }
  }, [defaultStageId, firstActiveExecId, defaultService, setValue, watch]);

  const onSubmit = async (values: LeadFormValues) => {
    await createLead.mutateAsync(values);
    router.push(APP_ROUTES.LEADS);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={APP_ROUTES.LEADS}
            className="grid size-9 place-items-center rounded-full border border-line-strong bg-surface-muted text-ink hover:bg-lime"
          >
            <Icon name="chevron-left" size={16} />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Create New Lead</h1>
            <p className="text-xs sm:text-sm text-muted">
              Full lead intake with dynamic Categories, Tax Services, Sources &amp; Pipeline Stages.
            </p>
          </div>
        </div>
      </header>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-modal border border-line bg-surface p-5 sm:p-7 shadow-(--shadow-card) space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Contact Name" required error={errors.fullName?.message}>
            <Input placeholder="e.g. Rohan Kulkarni" hasError={!!errors.fullName} {...register("fullName")} />
          </FormField>
          <FormField label="Business / Entity Name" required error={errors.businessName?.message}>
            <Input placeholder="e.g. Kulkarni Logistics LLP" hasError={!!errors.businessName} {...register("businessName")} />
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

          <FormField label="Assign Owner">
            <Controller
              name="assignedToId"
              control={control}
              render={({ field }) => <Select options={execOptions} value={field.value ?? ""} onChange={field.onChange} />}
            />
          </FormField>
          <FormField label="Priority">
            <Controller
              name="priority"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: "HIGH", label: "High" },
                    { value: "MEDIUM", label: "Medium" },
                    { value: "LOW", label: "Low" },
                  ]}
                />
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
                    { value: "HOT", label: "Hot" },
                    { value: "WARM", label: "Warm" },
                    { value: "COLD", label: "Cold" },
                  ]}
                />
              )}
            />
          </FormField>
          <FormField label="GSTIN / PAN Reference">
            <Input placeholder="Optional GSTIN or PAN" {...register("gstOrPanRef")} />
          </FormField>
          <FormField label="Expected Onboarding Date">
            <Controller
              name="expectedOnboardingDate"
              control={control}
              render={({ field }) => (
                <DateTimePicker mode="date" value={field.value ?? ""} onChange={field.onChange} placeholder="Select target date" />
              )}
            />
          </FormField>
          <FormField label="City">
            <Input placeholder="e.g. Pune" {...register("city")} />
          </FormField>
          <FormField label="State">
            <Input placeholder="e.g. Maharashtra" {...register("state")} />
          </FormField>
        </div>

        <FormField label="Tags">
          <Input placeholder="Comma separated e.g. GST Filing, Priority" {...register("tagsText")} />
        </FormField>

        <FormField label="Requirement Summary" error={errors.notesSummary?.message}>
          <Textarea placeholder="Describe tax/compliance inquiry..." {...register("notesSummary")} />
        </FormField>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Link href={APP_ROUTES.LEADS}>
            <Button variant="outline" className="w-full sm:w-auto">
              Cancel
            </Button>
          </Link>
          <Button type="submit" variant="lime" disabled={isSubmitting} className="w-full sm:w-auto">
            Create Lead
          </Button>
        </div>
      </form>
    </div>
  );
}
