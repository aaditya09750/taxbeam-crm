"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { DEFAULT_BRAND_SETTINGS } from "@/constants";
import { useBrandingQuery, useOperationsSuiteMutations } from "@/hooks";
import { brandSettingsSchema, type BrandSettingsValues } from "@/lib/validations";
import { Button, FormField, Input, Switch } from "@/components/ui";

export function BrandingSettingsPanel() {
  const { data: branding } = useBrandingQuery();
  const { saveBranding } = useOperationsSuiteMutations();

  const brandForm = useForm<BrandSettingsValues>({
    resolver: zodResolver(brandSettingsSchema),
    defaultValues: {
      companyName: DEFAULT_BRAND_SETTINGS.companyName,
      portalSubtitle: DEFAULT_BRAND_SETTINGS.portalSubtitle,
      customDomain: DEFAULT_BRAND_SETTINGS.customDomain,
      pwaEnabled: DEFAULT_BRAND_SETTINGS.pwaEnabled,
    },
  });

  useEffect(() => {
    if (!branding) return;
    brandForm.reset({
      companyName: branding.companyName,
      portalSubtitle: branding.portalSubtitle,
      customDomain: branding.customDomain,
      pwaEnabled: branding.pwaEnabled,
    });
  }, [branding, brandForm]);

  return (
    <form
      onSubmit={brandForm.handleSubmit(async (values) => {
        await saveBranding.mutateAsync({
          companyName: values.companyName,
          portalSubtitle: values.portalSubtitle,
          customDomain: values.customDomain,
          pwaEnabled: values.pwaEnabled,
          logoUrl: branding?.logoUrl ?? DEFAULT_BRAND_SETTINGS.logoUrl,
          primaryAccentHex: branding?.primaryAccentHex ?? DEFAULT_BRAND_SETTINGS.primaryAccentHex,
        });
      })}
      className="rounded-[24px] border border-line bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-4 max-w-3xl"
    >
      <div>
        <h2 className="text-base font-medium text-ink">Organization Branding &amp; Portal Identity</h2>
        <p className="text-xs text-muted">
          Update client-facing labels, custom domain &amp; PWA install manifest status.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Company Name" required error={brandForm.formState.errors.companyName?.message}>
          <Input {...brandForm.register("companyName")} />
        </FormField>
        <FormField label="Custom Portal Domain" required error={brandForm.formState.errors.customDomain?.message}>
          <Input {...brandForm.register("customDomain")} className="font-mono" />
        </FormField>
      </div>

      <FormField label="Customer Portal Subtitle" required error={brandForm.formState.errors.portalSubtitle?.message}>
        <Input {...brandForm.register("portalSubtitle")} />
      </FormField>

      <div className="rounded-2xl border border-line bg-surface-muted/40 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-ink">Installable Web App (PWA)</p>
          <p className="text-xs text-muted">Active Theme: Light Green (#D2EE39 + #1B3B2B)</p>
        </div>
        <Controller
          name="pwaEnabled"
          control={brandForm.control}
          render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="PWA Enabled" />}
        />
      </div>

      <div className="flex justify-end border-t border-line pt-4">
        <Button type="submit" variant="lime" disabled={saveBranding.isPending}>
          {saveBranding.isPending ? "Saving..." : "Save Branding Settings"}
        </Button>
      </div>
    </form>
  );
}
