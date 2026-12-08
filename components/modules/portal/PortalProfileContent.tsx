"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useOperationsSuiteMutations, usePortalOverviewQuery } from "@/hooks";
import { sanitizePhoneInput } from "@/lib";
import { portalProfileSchema, type PortalProfileValues } from "@/lib/validations";
import { Button, EmptyState, FormField, Icon, Input, ModuleSkeleton, StatusBadge } from "@/components/ui";

export function PortalProfileContent() {
  const { data: portal, isLoading, isError, error, refetch } = usePortalOverviewQuery();
  const { updatePortalProfile } = useOperationsSuiteMutations();

  const [editing, setEditing] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PortalProfileValues>({
    resolver: zodResolver(portalProfileSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: { fullName: "", phone: "" },
  });

  useEffect(() => {
    if (!portal) return;
    reset({
      fullName: portal.fullName,
      phone: sanitizePhoneInput(portal.phone),
    });
  }, [portal, reset]);

  if (isLoading && !portal) {
    return <ModuleSkeleton />;
  }

  if (isError || !portal) {
    return (
      <EmptyState
        title="Profile Unavailable"
        description={
          error instanceof Error
            ? error.message
            : "Your Customer Portal status is currently paused or unlinked."
        }
        icon="info"
        action={
          <Button variant="lime" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  const onSubmit = async (values: PortalProfileValues) => {
    setSubmitError(null);
    try {
      await updatePortalProfile.mutateAsync({
        fullName: values.fullName.trim(),
        phone: sanitizePhoneInput(values.phone),
      });
      setEditing(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not save contact details.");
    }
  };

  return (
    <div className="rounded-[24px] border border-line bg-surface p-5 sm:p-7 shadow-[var(--shadow-card)] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
        <div>
          <h1 className="text-xl font-medium text-ink">Personal &amp; Business Profile</h1>
          <p className="text-xs text-muted">Verified Tax Beam client account record</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge label={portal.customerCode} tone="lime" />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSubmitError(null);
              setEditing((v) => !v);
            }}
          >
            <Icon name="pencil" size={14} />
            <span>{editing ? "Cancel" : "Update Contact"}</span>
          </Button>
        </div>
      </div>

      {editing ? (
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {submitError && (
            <div className="rounded-[13px] border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
              {submitError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Primary Authorized Contact" required error={errors.fullName?.message}>
              <Input
                maxLength={80}
                hasError={Boolean(errors.fullName)}
                {...register("fullName")}
              />
            </FormField>

            <FormField label="Registered Phone Number" required error={errors.phone?.message}>
              <Controller
                name="phone"
                control={control}
                render={({ field }) => (
                  <Input
                    type="tel"
                    inputMode="tel"
                    maxLength={20}
                    className="font-mono tabular-metrics"
                    hasError={Boolean(errors.phone)}
                    value={field.value}
                    onChange={(e) => field.onChange(sanitizePhoneInput(e.target.value))}
                    onBlur={field.onBlur}
                  />
                )}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="lime" size="sm" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Contact Updates"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase text-muted">Full Name</p>
            <p className="mt-1 text-sm font-medium text-ink">{portal.fullName}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-muted">Business Name</p>
            <p className="mt-1 text-sm font-medium text-ink">{portal.businessName}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-muted">Registered Email</p>
            <p className="mt-1 text-sm font-medium text-ink">{portal.email}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-muted">Registered Phone</p>
            <p className="mt-1 text-sm font-medium text-ink tabular-metrics">{portal.phone}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs uppercase text-muted">Active Tax / Compliance Engagement</p>
            <p className="mt-1 text-sm font-medium text-forest">{portal.serviceCategory}</p>
          </div>
        </div>
      )}
    </div>
  );
}
