"use client";

import {
  Controller,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
  type UseFormWatch,
} from "react-hook-form";
import {
  isValidGstinOrPan,
  parseOptionalInteger,
  sanitizeGstinPanInput,
  sanitizeIntegerInput,
  sanitizePhoneInput,
} from "@/lib";
import type { LeadFormValues } from "@/lib/validations";
import type { SelectOption, UserRole } from "@/types";
import { DateTimePicker, FormField, Input, Select, Textarea } from "@/components/ui";
import { LeadCatalogFields } from "./LeadCatalogFields";

interface LeadCoreFieldsProps {
  control: Control<LeadFormValues>;
  register: UseFormRegister<LeadFormValues>;
  watch: UseFormWatch<LeadFormValues>;
  setValue: UseFormSetValue<LeadFormValues>;
  errors: FieldErrors<LeadFormValues>;
  execOptions: SelectOption[];
  currentUserId?: string;
  currentUserRole?: UserRole;
  notesLabel?: string;
  notesPlaceholder?: string;
}

/**
 * Reusable core form fields shared across Add/Edit Lead modal and Create Lead page.
 * Enforces real-time input sanitization and consistent inline error presentation.
 */
export function LeadCoreFields({
  control,
  register,
  watch,
  setValue,
  errors,
  execOptions,
  currentUserId,
  currentUserRole,
  notesLabel = "Initial Notes",
  notesPlaceholder = "Requirement summary, expected package, or callback instruction...",
}: LeadCoreFieldsProps) {
  const selectedOwnerId = watch("assignedToId") ?? "";
  const gstValue = (watch("gstOrPanRef") ?? "").trim();
  const notesValue = watch("notesSummary") ?? "";
  const assignedToPeerExec =
    currentUserRole === "SALES_EXECUTIVE" &&
    Boolean(selectedOwnerId) &&
    Boolean(currentUserId) &&
    selectedOwnerId !== currentUserId;

  const peerExecLabel = execOptions.find((opt) => opt.value === selectedOwnerId)?.label;

  return (
    <>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <FormField label="Contact Name" required error={errors.fullName?.message}>
          <Input
            placeholder="e.g. Rohan Kulkarni"
            autoComplete="name"
            maxLength={80}
            hasError={Boolean(errors.fullName)}
            {...register("fullName")}
          />
        </FormField>

        <FormField label="Business / Entity Name" required error={errors.businessName?.message}>
          <Input
            placeholder="e.g. Kulkarni Logistics LLP"
            maxLength={120}
            hasError={Boolean(errors.businessName)}
            {...register("businessName")}
          />
        </FormField>

        <FormField label="Email Address" required error={errors.email?.message}>
          <Input
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={120}
            placeholder="rohan@company.in"
            hasError={Boolean(errors.email)}
            {...register("email")}
          />
        </FormField>

        <FormField label="Phone Number" required error={errors.phone?.message}>
          <Controller
            name="phone"
            control={control}
            render={({ field }) => (
              <Input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={20}
                placeholder="+91 98111 45210"
                className="tabular-metrics"
                hasError={Boolean(errors.phone)}
                value={field.value ?? ""}
                onChange={(e) => field.onChange(sanitizePhoneInput(e.target.value))}
                onBlur={field.onBlur}
              />
            )}
          />
        </FormField>

        <LeadCatalogFields control={control} watch={watch} setValue={setValue} errors={errors} />

        <FormField label="Estimated Fee (INR)" error={errors.estimatedValueInr?.message}>
          <Controller
            name="estimatedValueInr"
            control={control}
            render={({ field }) => (
              <Input
                type="text"
                inputMode="numeric"
                maxLength={9}
                className="tabular-metrics"
                placeholder="25000"
                hasError={Boolean(errors.estimatedValueInr)}
                value={field.value === undefined || Number.isNaN(field.value) ? "" : String(field.value)}
                onChange={(e) => {
                  const digits = sanitizeIntegerInput(e.target.value);
                  field.onChange(parseOptionalInteger(digits));
                }}
                onBlur={field.onBlur}
              />
            )}
          />
        </FormField>

        <FormField
          label="Assign Sales Executive"
          error={errors.assignedToId?.message}
          hint={
            assignedToPeerExec
              ? `Assigning to ${peerExecLabel ?? "another executive"} transfers this lead to their personal pipeline.`
              : undefined
          }
        >
          <Controller
            name="assignedToId"
            control={control}
            render={({ field }) => (
              <Select
                options={execOptions}
                value={field.value ?? ""}
                hasError={Boolean(errors.assignedToId)}
                onChange={field.onChange}
              />
            )}
          />
        </FormField>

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
                  { value: "HIGH", label: "High" },
                  { value: "MEDIUM", label: "Medium" },
                  { value: "LOW", label: "Low" },
                ]}
              />
            )}
          />
        </FormField>

        <FormField label="Lead Temperature" error={errors.temperature?.message}>
          <Controller
            name="temperature"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                hasError={Boolean(errors.temperature)}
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

        <FormField
          label="GSTIN / PAN (Optional)"
          error={errors.gstOrPanRef?.message}
          hint={
            gstValue && !isValidGstinOrPan(gstValue)
              ? "Non-standard PAN (10) / GSTIN (15) format — optional, safe to save."
              : undefined
          }
        >
          <Controller
            name="gstOrPanRef"
            control={control}
            render={({ field }) => (
              <Input
                maxLength={20}
                className="font-mono uppercase"
                placeholder="e.g. 27AAACK9120L1Z1"
                hasError={Boolean(errors.gstOrPanRef)}
                value={field.value ?? ""}
                onChange={(e) => field.onChange(sanitizeGstinPanInput(e.target.value))}
                onBlur={field.onBlur}
              />
            )}
          />
        </FormField>

        <FormField label="Expected Onboarding Date" error={errors.expectedOnboardingDate?.message}>
          <Controller
            name="expectedOnboardingDate"
            control={control}
            render={({ field }) => (
              <DateTimePicker
                mode="date"
                value={field.value ?? ""}
                hasError={Boolean(errors.expectedOnboardingDate)}
                onChange={field.onChange}
                placeholder="Optional target onboarding date"
              />
            )}
          />
        </FormField>

        <FormField label="City" error={errors.city?.message}>
          <Input placeholder="e.g. Pune" maxLength={60} hasError={Boolean(errors.city)} {...register("city")} />
        </FormField>

        <FormField label="State" error={errors.state?.message}>
          <Input
            placeholder="e.g. Maharashtra"
            maxLength={60}
            hasError={Boolean(errors.state)}
            {...register("state")}
          />
        </FormField>
      </div>

      <FormField label="Tags (Comma separated)" error={errors.tagsText?.message}>
        <Input
          placeholder="e.g. Multi-State GST, Retainer"
          maxLength={200}
          hasError={Boolean(errors.tagsText)}
          {...register("tagsText")}
        />
      </FormField>

      <FormField
        label={notesLabel}
        error={errors.notesSummary?.message}
        hint={`${notesValue.length}/500 characters`}
      >
        <Textarea
          maxLength={500}
          placeholder={notesPlaceholder}
          hasError={Boolean(errors.notesSummary)}
          {...register("notesSummary")}
        />
      </FormField>
    </>
  );
}
