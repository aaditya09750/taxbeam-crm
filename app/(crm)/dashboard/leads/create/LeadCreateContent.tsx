"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { APP_ROUTES } from "@/constants";
import { useLeadMutations } from "@/hooks";
import { sanitizeGstinPanInput, sanitizePhoneInput, toast } from "@/lib";
import { leadFormSchema, type LeadFormValues } from "@/lib/validations";
import { LeadCoreFields, useLeadFormDefaults } from "@/components/modules/leads";
import { Button, Icon } from "@/components/ui";

export function LeadCreateContent() {
  const router = useRouter();
  const { createLead } = useLeadMutations();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    currentUser,
    defaultStageId,
    defaultService,
    defaultOwnerId,
    execOptions,
    buildDefaultValues,
  } = useLeadFormDefaults("Unassigned (Orphan Queue)");

  const {
    control,
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: buildDefaultValues(),
  });

  useEffect(() => {
    if (!watch("stageId") && defaultStageId) {
      setValue("stageId", defaultStageId);
    }
    if (!watch("assignedToId") && defaultOwnerId) {
      setValue("assignedToId", defaultOwnerId);
    }
    if (!watch("serviceId") && defaultService) {
      setValue("categoryId", defaultService.categoryId);
      setValue("serviceId", defaultService.id);
      setValue("serviceCategory", defaultService.name);
      setValue("estimatedValueInr", defaultService.defaultFeeInr);
    }
  }, [defaultStageId, defaultOwnerId, defaultService, setValue, watch]);

  const onSubmit = async (values: LeadFormValues) => {
    setSubmitError(null);
    const cleanValues: LeadFormValues = {
      ...values,
      email: values.email.trim().toLowerCase(),
      phone: sanitizePhoneInput(values.phone),
      gstOrPanRef: values.gstOrPanRef ? sanitizeGstinPanInput(values.gstOrPanRef) : "",
      estimatedValueInr:
        typeof values.estimatedValueInr === "number" && Number.isFinite(values.estimatedValueInr)
          ? values.estimatedValueInr
          : undefined,
    };

    try {
      const created = await createLead.mutateAsync(cleanValues);
      if (
        currentUser?.role === "SALES_EXECUTIVE" &&
        created.assignedToId &&
        created.assignedToId !== currentUser.id
      ) {
        toast.info(`Lead transferred to ${created.assignedToName ?? "assigned executive"}'s pipeline.`);
      }
      router.push(APP_ROUTES.LEADS);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not create lead. Verify details and try again.");
    }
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
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-modal border border-line bg-surface p-5 sm:p-7 shadow-(--shadow-card) space-y-5"
      >
        {submitError && (
          <div className="rounded-[14px] border border-danger/30 bg-danger-soft px-4 py-3 text-xs text-danger">
            {submitError}
          </div>
        )}

        <LeadCoreFields
          control={control}
          register={register}
          watch={watch}
          setValue={setValue}
          errors={errors}
          execOptions={execOptions}
          currentUserId={currentUser?.id}
          currentUserRole={currentUser?.role}
          notesLabel="Requirement Summary"
          notesPlaceholder="Describe tax/compliance inquiry..."
        />

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Link href={APP_ROUTES.LEADS}>
            <Button type="button" variant="outline" className="w-full sm:w-auto">
              Cancel
            </Button>
          </Link>
          <Button type="submit" variant="lime" disabled={isSubmitting} className="w-full sm:w-auto">
            {isSubmitting ? "Creating Lead..." : "Create Lead"}
          </Button>
        </div>
      </form>
    </div>
  );
}
