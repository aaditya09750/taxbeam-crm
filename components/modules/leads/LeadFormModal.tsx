"use client";

import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useLeadMutations, useLeadSuiteMutations } from "@/hooks";
import { sanitizeGstinPanInput, sanitizePhoneInput, toast } from "@/lib";
import { leadFormSchema, type LeadFormValues } from "@/lib/validations";
import type { Lead } from "@/types";
import { Button, Modal } from "@/components/ui";
import { LeadCoreFields } from "./LeadCoreFields";
import { useLeadFormDefaults } from "./useLeadFormDefaults";

interface LeadFormModalProps {
  open: boolean;
  onClose: () => void;
  editingLead?: Lead | null;
  onCreated?: (lead: Lead) => void;
}

export function LeadFormModal({ open, onClose, editingLead = null, onCreated }: LeadFormModalProps) {
  const { createLead } = useLeadMutations();
  const { updateLead } = useLeadSuiteMutations();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    currentUser,
    services,
    defaultStageId,
    defaultService,
    defaultOwnerId,
    execOptions,
    buildDefaultValues,
  } = useLeadFormDefaults("Unassigned (Assign Later)");

  const {
    control,
    register,
    watch,
    setValue,
    handleSubmit,
    reset,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: buildDefaultValues(),
  });

  const prevSessionKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open) {
      prevSessionKeyRef.current = null;
      return;
    }
    const sessionKey = editingLead ? `edit:${editingLead.id}` : "create";
    if (prevSessionKeyRef.current === sessionKey) return;
    prevSessionKeyRef.current = sessionKey;

    setSubmitError(null);
    clearErrors();
    if (editingLead) {
      const matchedSrv = services.find((s) => s.name === editingLead.serviceCategory);
      reset({
        fullName: editingLead.fullName,
        businessName: editingLead.businessName,
        email: editingLead.email,
        phone: sanitizePhoneInput(editingLead.phone),
        categoryId: editingLead.categoryId ?? matchedSrv?.categoryId ?? "",
        serviceId: editingLead.serviceId ?? matchedSrv?.id ?? "",
        serviceCategory: editingLead.serviceCategory,
        source: editingLead.source,
        subSource: editingLead.subSource ?? "",
        priority: editingLead.priority,
        temperature: editingLead.temperature,
        stageId: editingLead.stageId,
        assignedToId: editingLead.assignedToId ?? "",
        estimatedValueInr: Number.isFinite(editingLead.estimatedValueInr)
          ? editingLead.estimatedValueInr
          : undefined,
        city: editingLead.city ?? "",
        state: editingLead.state ?? "",
        gstOrPanRef: sanitizeGstinPanInput(editingLead.gstOrPanRef ?? ""),
        tagsText: editingLead.tags?.join(", ") ?? "",
        expectedOnboardingDate: editingLead.expectedOnboardingDate ?? "",
        notesSummary: editingLead.notesSummary ?? "",
      });
    } else {
      reset(buildDefaultValues());
    }
  }, [open, editingLead, reset, clearErrors, buildDefaultValues, services]);

  useEffect(() => {
    if (!open || editingLead) return;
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
  }, [open, editingLead, defaultStageId, defaultOwnerId, defaultService, setValue, watch]);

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
      if (editingLead) {
        await updateLead.mutateAsync({ id: editingLead.id, values: cleanValues });
      } else {
        const created = await createLead.mutateAsync(cleanValues);
        if (
          currentUser?.role === "SALES_EXECUTIVE" &&
          created.assignedToId &&
          created.assignedToId !== currentUser.id
        ) {
          toast.info(`Lead transferred to ${created.assignedToName ?? "assigned executive"}'s pipeline.`);
        }
        onCreated?.(created);
      }
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not save lead. Please verify fields and try again.");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingLead ? `Edit Lead — ${editingLead.fullName}` : "Add New Tax Beam Lead"}
      subtitle="Dynamic categories, services, sources, sub-sources, temperature & owner"
      size="lg"
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
        />

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="lime" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : editingLead ? "Save Changes" : "Save Lead"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
