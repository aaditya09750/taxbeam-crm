"use client";

import { useMemo, useState } from "react";
import {
  Controller,
  type Control,
  type FieldErrors,
  type UseFormSetValue,
  type UseFormWatch,
} from "react-hook-form";
import {
  useCatalogMutations,
  useLeadMutations,
  useLeadSourcesQuery,
  useLeadSubSourcesQuery,
  useLeadSuiteMutations,
  useServiceCategoriesQuery,
  useStagesQuery,
  useTaxServicesQuery,
} from "@/hooks";
import { parseOptionalInteger, sanitizeIntegerInput } from "@/lib";
import { quickCatalogEntrySchema, type LeadFormValues } from "@/lib/validations";
import { useSessionStore } from "@/stores";
import { Button, FormField, Icon, Input, Modal, Select } from "@/components/ui";

type QuickKind = "category" | "service" | "source" | "subSource" | "stage" | null;

interface LeadCatalogFieldsProps {
  control: Control<LeadFormValues>;
  watch: UseFormWatch<LeadFormValues>;
  setValue: UseFormSetValue<LeadFormValues>;
  errors: FieldErrors<LeadFormValues>;
}

/**
 * Dynamic catalog dropdowns (Category, Service, Source, Sub-Source, Pipeline Stage)
 * paired with a portal-safe, non-nested Quick-Add modal for administrators.
 */
export function LeadCatalogFields({ control, watch, setValue, errors }: LeadCatalogFieldsProps) {
  const { user } = useSessionStore();
  const isAdmin = user?.role === "SUPER_ADMIN";

  const { data: categories = [] } = useServiceCategoriesQuery();
  const { data: services = [] } = useTaxServicesQuery();
  const { data: sources = [] } = useLeadSourcesQuery();
  const { data: subSources = [] } = useLeadSubSourcesQuery();
  const { data: stages = [] } = useStagesQuery();

  const { createLeadSource } = useLeadSuiteMutations();
  const { addPipelineStage } = useLeadMutations();
  const { createCategory, createService, createSubSource } = useCatalogMutations();

  const [quickKind, setQuickKind] = useState<QuickKind>(null);
  const [quickName, setQuickName] = useState("");
  const [quickCode, setQuickCode] = useState("");
  const [quickFee, setQuickFee] = useState("25000");
  const [quickError, setQuickError] = useState<string | null>(null);
  const [quickFieldErrors, setQuickFieldErrors] = useState<{ name?: string; code?: string; fee?: string }>({});
  const [quickSaving, setQuickSaving] = useState(false);

  const selectedCategoryId = watch("categoryId");
  const selectedSourceCode = watch("source");

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active),
    [categories],
  );

  const activeServices = useMemo(() => {
    const base = services.filter((s) => s.active);
    if (!selectedCategoryId) return base;
    const filtered = base.filter((s) => s.categoryId === selectedCategoryId);
    return filtered.length > 0 ? filtered : base;
  }, [services, selectedCategoryId]);

  const activeSources = useMemo(
    () => sources.filter((s) => s.active),
    [sources],
  );

  const activeSubSources = useMemo(
    () => subSources.filter((s) => s.active && s.sourceCode === selectedSourceCode),
    [subSources, selectedSourceCode],
  );

  const leadStages = useMemo(
    () => [...stages.filter((s) => s.scope === "LEAD")].sort((a, b) => a.order - b.order),
    [stages],
  );

  const openQuickModal = (kind: QuickKind) => {
    setQuickName("");
    setQuickCode("");
    setQuickFee("25000");
    setQuickError(null);
    setQuickFieldErrors({});
    setQuickKind(kind);
  };

  const renderQuickTrigger = (kind: QuickKind, label: string) =>
    isAdmin ? (
      <button
        type="button"
        onClick={() => openQuickModal(kind)}
        className="text-[11px] font-medium text-forest hover:underline inline-flex items-center gap-0.5"
      >
        <Icon name="plus" size={11} />
        <span>{label}</span>
      </button>
    ) : null;

  const handleQuickSave = async () => {
    if (!quickKind || quickSaving) return;
    setQuickError(null);
    setQuickFieldErrors({});

    const feeValue = quickKind === "service" ? parseOptionalInteger(quickFee) : undefined;
    const parsed = quickCatalogEntrySchema.safeParse({
      name: quickName,
      code: quickCode || undefined,
      defaultFeeInr: feeValue,
    });

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setQuickFieldErrors({
        name: flat.name?.[0],
        code: flat.code?.[0],
        fee: flat.defaultFeeInr?.[0],
      });
      return;
    }

    const cleanName = parsed.data.name;
    const generatedCode = (parsed.data.code || cleanName)
      .toUpperCase()
      .replace(/[^A-Z0-9_]+/g, "_");

    setQuickSaving(true);
    try {
      if (quickKind === "category") {
        const created = await createCategory.mutateAsync({ name: cleanName, code: generatedCode });
        setValue("categoryId", created.id, { shouldDirty: true, shouldValidate: true });
      } else if (quickKind === "service") {
        const catId = selectedCategoryId || activeCategories[0]?.id || categories[0]?.id || "";
        if (!catId) {
          setQuickError("Create a Service Category first before adding a Tax Service.");
          return;
        }
        const created = await createService.mutateAsync({
          categoryId: catId,
          name: cleanName,
          code: generatedCode,
          defaultFeeInr: parsed.data.defaultFeeInr ?? 20000,
        });
        setValue("categoryId", created.categoryId, { shouldDirty: true, shouldValidate: true });
        setValue("serviceId", created.id, { shouldDirty: true, shouldValidate: true });
        setValue("serviceCategory", created.name, { shouldDirty: true, shouldValidate: true });
        setValue("estimatedValueInr", created.defaultFeeInr, { shouldDirty: true, shouldValidate: true });
      } else if (quickKind === "source") {
        const created = await createLeadSource.mutateAsync({
          name: cleanName,
          code: generatedCode,
          colorHex: "#1B3B2B",
        });
        setValue("source", created.code, { shouldDirty: true, shouldValidate: true });
        setValue("subSource", "", { shouldDirty: true });
      } else if (quickKind === "subSource") {
        const created = await createSubSource.mutateAsync({
          sourceCode: selectedSourceCode || activeSources[0]?.code || "WEBSITE",
          name: cleanName,
          code: generatedCode,
        });
        setValue("subSource", created.name, { shouldDirty: true });
      } else if (quickKind === "stage") {
        const created = await addPipelineStage.mutateAsync({
          name: cleanName,
          scope: "LEAD",
          colorTone: "lime",
          notifyOnEntry: false,
        });
        setValue("stageId", created.id, { shouldDirty: true, shouldValidate: true });
      }

      setQuickKind(null);
    } catch (err) {
      setQuickError(err instanceof Error ? err.message : "Could not save item.");
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <>
      <FormField label="Service Category">
        <div className="space-y-1">
          <div className="flex justify-end">{renderQuickTrigger("category", "Add Category")}</div>
          <Controller
            name="categoryId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value ?? ""}
                placeholder="All Compliance Categories"
                onChange={(nextCatId) => {
                  field.onChange(nextCatId);
                  const firstMatch = services.find((s) => s.active && s.categoryId === nextCatId);
                  if (firstMatch) {
                    setValue("serviceId", firstMatch.id);
                    setValue("serviceCategory", firstMatch.name);
                    setValue("estimatedValueInr", firstMatch.defaultFeeInr);
                  }
                }}
                options={[
                  { value: "", label: "All Categories" },
                  ...activeCategories.map((c) => ({ value: c.id, label: c.name })),
                ]}
              />
            )}
          />
        </div>
      </FormField>

      <FormField label="Tax Service" required error={errors.serviceCategory?.message}>
        <div className="space-y-1">
          <div className="flex justify-end">{renderQuickTrigger("service", "Add Service")}</div>
          <Controller
            name="serviceCategory"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                hasError={Boolean(errors.serviceCategory)}
                placeholder="Select Tax Service..."
                onChange={(serviceName) => {
                  field.onChange(serviceName);
                  const matched = services.find((s) => s.name === serviceName);
                  if (matched) {
                    setValue("serviceId", matched.id);
                    setValue("categoryId", matched.categoryId);
                    setValue("estimatedValueInr", matched.defaultFeeInr);
                  }
                }}
                options={activeServices.map((s) => ({ value: s.name, label: s.name }))}
              />
            )}
          />
        </div>
      </FormField>

      <FormField label="Lead Source" required error={errors.source?.message}>
        <div className="space-y-1">
          <div className="flex justify-end">{renderQuickTrigger("source", "Add Source")}</div>
          <Controller
            name="source"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                hasError={Boolean(errors.source)}
                onChange={(code) => {
                  field.onChange(code);
                  setValue("subSource", "");
                }}
                options={activeSources.map((s) => ({ value: s.code, label: s.name }))}
              />
            )}
          />
        </div>
      </FormField>

      <FormField label="Lead Sub-Source" error={errors.subSource?.message}>
        <div className="space-y-1">
          <div className="flex justify-end">{renderQuickTrigger("subSource", "Add Sub-Source")}</div>
          <Controller
            name="subSource"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value ?? ""}
                hasError={Boolean(errors.subSource)}
                placeholder="Optional sub-source..."
                onChange={field.onChange}
                options={[
                  { value: "", label: "Direct / None" },
                  ...activeSubSources.map((sub) => ({ value: sub.name, label: sub.name })),
                ]}
              />
            )}
          />
        </div>
      </FormField>

      <FormField label="Pipeline Stage" required error={errors.stageId?.message}>
        <div className="space-y-1">
          <div className="flex justify-end">{renderQuickTrigger("stage", "Add Stage")}</div>
          <Controller
            name="stageId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                hasError={Boolean(errors.stageId)}
                onChange={field.onChange}
                options={leadStages.map((s) => ({ value: s.id, label: s.name }))}
              />
            )}
          />
        </div>
      </FormField>

      <Modal
        open={Boolean(quickKind)}
        onClose={() => setQuickKind(null)}
        title={
          quickKind === "category"
            ? "Quick-Add Service Category"
            : quickKind === "service"
              ? "Quick-Add Tax Service"
              : quickKind === "source"
                ? "Quick-Add Lead Source"
                : quickKind === "subSource"
                  ? "Quick-Add Lead Sub-Source"
                  : "Quick-Add Pipeline Stage"
        }
        subtitle="Immediately saved & available across all Tax Beam dropdowns."
        size="sm"
      >
        <div
          className="space-y-3.5"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.stopPropagation();
              void handleQuickSave();
            }
          }}
        >
          {quickError && (
            <div className="rounded-[13px] border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
              {quickError}
            </div>
          )}

          <FormField label="Display Name" required error={quickFieldErrors.name}>
            <Input
              value={quickName}
              hasError={Boolean(quickFieldErrors.name)}
              maxLength={60}
              onChange={(e) => setQuickName(e.target.value)}
              placeholder="Enter label..."
            />
          </FormField>

          {quickKind !== "stage" && (
            <FormField label="Code (Optional)" error={quickFieldErrors.code}>
              <Input
                value={quickCode}
                hasError={Boolean(quickFieldErrors.code)}
                maxLength={40}
                onChange={(e) => setQuickCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""))}
                placeholder="AUTO_GENERATED"
                className="font-mono uppercase"
              />
            </FormField>
          )}

          {quickKind === "service" && (
            <FormField label="Default Est. Fee (INR)" error={quickFieldErrors.fee}>
              <Input
                type="text"
                inputMode="numeric"
                value={quickFee}
                hasError={Boolean(quickFieldErrors.fee)}
                onChange={(e) => setQuickFee(sanitizeIntegerInput(e.target.value))}
                placeholder="25000"
                className="tabular-metrics"
              />
            </FormField>
          )}

          <div className="flex justify-end gap-2 border-t border-line pt-3">
            <Button type="button" variant="ghost" onClick={() => setQuickKind(null)} disabled={quickSaving}>
              Cancel
            </Button>
            <Button type="button" variant="lime" onClick={() => void handleQuickSave()} disabled={quickSaving}>
              {quickSaving ? "Saving..." : "Save & Select"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
