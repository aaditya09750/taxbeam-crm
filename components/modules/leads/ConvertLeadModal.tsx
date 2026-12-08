"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useLeadSuiteMutations, useStagesQuery } from "@/hooks";
import { toast } from "@/lib";
import { convertLeadSchema, type ConvertLeadValues } from "@/lib/validations";
import type { Lead, LeadConversionResult } from "@/types";
import { Button, FormField, Icon, Input, Modal, Select, Switch } from "@/components/ui";

interface ConvertLeadModalProps {
  lead: Lead | null;
  onClose: () => void;
}

export function ConvertLeadModal({ lead, onClose }: ConvertLeadModalProps) {
  const { data: stages = [] } = useStagesQuery();
  const { convertLead } = useLeadSuiteMutations();
  const [result, setResult] = useState<LeadConversionResult | null>(null);

  const customerStages = stages.filter((s) => s.scope === "CUSTOMER").sort((a, b) => a.order - b.order);

  const {
    control,
    register,
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ConvertLeadValues>({
    resolver: zodResolver(convertLeadSchema),
    defaultValues: {
      gstOrPanRef: lead?.gstOrPanRef ?? "",
      customerStageId: customerStages[0]?.id ?? "",
      portalEnabled: true,
      temporaryPassword: "",
    },
  });

  useEffect(() => {
    if (!watch("customerStageId") && customerStages[0]?.id) {
      setValue("customerStageId", customerStages[0].id);
    }
  }, [customerStages, setValue, watch]);

  if (!lead) return null;

  const handleClose = () => {
    setResult(null);
    reset();
    onClose();
  };

  const onSubmit = async (values: ConvertLeadValues) => {
    const converted = await convertLead.mutateAsync({
      leadId: lead.id,
      input: {
        ...values,
        temporaryPassword: values.temporaryPassword || undefined,
      },
    });
    setResult(converted);
  };

  const copyCredentials = () => {
    if (!result) return;
    navigator.clipboard?.writeText(`Portal Email: ${result.portalEmail}\nPassword: ${result.temporaryPassword}`);
    toast.success("Customer portal credentials copied.");
  };

  return (
    <Modal
      open={!!lead}
      onClose={handleClose}
      title={result ? `Customer Active — ${result.customerCode}` : `Convert Lead — ${lead.fullName}`}
      subtitle={
        result
          ? "Lead details, tasks, and follow-ups migrated to Customer record."
          : `${lead.businessName} • ${lead.serviceCategory}`
      }
      size="md"
    >
      {result ? (
        <div className="space-y-4">
          <div className="rounded-[22px] border border-positive/25 bg-positive-soft/40 p-4 space-y-2">
            <div className="flex items-center gap-2 text-positive font-medium text-sm">
              <Icon name="check-circle" size={18} />
              <span>Lead Converted Successfully</span>
            </div>
            <p className="text-xs text-ink-soft">
              Customer Portal login credentials are prepared cleanly with internal sales notes kept strictly private.
            </p>
            <div className="rounded-[14px] border border-line bg-surface p-3 text-xs space-y-1 tabular-metrics">
              <p>
                <span className="text-muted">Customer Code:</span> <strong className="text-ink">{result.customerCode}</strong>
              </p>
              <p>
                <span className="text-muted">Portal Email:</span> <strong className="text-ink">{result.portalEmail}</strong>
              </p>
              <p>
                <span className="text-muted">Temporary Password:</span>{" "}
                <strong className="text-ink">{result.temporaryPassword}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={copyCredentials}>
              <Icon name="copy" size={15} />
              <span>Copy Credentials</span>
            </Button>
            <Button variant="lime" onClick={handleClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="rounded-[18px] border border-line bg-canvas/70 p-3.5 text-xs space-y-1">
            <p className="font-medium text-ink">{lead.businessName}</p>
            <p className="text-muted">
              {lead.phone} • {lead.email}
            </p>
          </div>

          <FormField label="Initial Customer Delivery Stage" required error={errors.customerStageId?.message}>
            <Controller
              name="customerStageId"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={field.onChange}
                  options={customerStages.map((s) => ({ value: s.id, label: s.name }))}
                />
              )}
            />
          </FormField>

          <FormField label="GSTIN / PAN Reference" error={errors.gstOrPanRef?.message}>
            <Input placeholder="e.g. 27AAACK9120L1Z1" {...register("gstOrPanRef")} />
          </FormField>

          <FormField label="Temporary Portal Password (Optional)" error={errors.temporaryPassword?.message}>
            <Input type="text" placeholder="Defaults to TaxBeam@2026" {...register("temporaryPassword")} />
          </FormField>

          <Controller
            name="portalEnabled"
            control={control}
            render={({ field }) => (
              <Switch
                checked={field.value}
                onChange={field.onChange}
                label="Activate privacy-isolated Customer Portal login immediately"
              />
            )}
          />

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" variant="lime" disabled={isSubmitting}>
              <Icon name="user-check" size={15} />
              <span>Convert to Customer</span>
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
