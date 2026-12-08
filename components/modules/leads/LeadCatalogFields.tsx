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
import type { LeadFormValues } from "@/lib/validations";
import { useSessionStore } from "@/stores";
import { Button, FormField, Icon, Input, Modal, Select } from "@/components/ui";

type QuickKind = "category" | "service" | "source" | "subSource" | "stage" | null;

interface LeadCatalogFieldsProps {
  control: Control<LeadFormValues>;
  watch: UseFormWatch<LeadFormValues>;
  setValue: UseFormSetValue<LeadFormValues>;
  errors: FieldErrors<LeadFormValues>;
}

export function LeadCatalogFields({ control, watch, setValue, errors }: LeadCatalogFieldsProps) {
  const { user } = useSessionStore();
  const isAdmin = user?.role === "SUPER_ADMIN";

  const { data: categories = [] } = useServiceCategoriesQuery();
  const { data: services = [] } = useTaxServicesQuery();
  const { data: sources = [] } = useLeadSourcesQuery();
  const { data: subSources = [] } = useLeadSubSourcesQuery();
  const { data: stages = [] } = useStagesQuery();

  const { createLeadSource, addPipelineStage } = {
    ...useLeadSuiteMutations(),
    ...useLeadMutations(),
  };
  const { createCategory, createService, createSubSource } = useCatalogMutations();

  const [quickKind, setQuickKind] = useState<QuickKind>(null);
  const [quickName, setQuickName] = useState("");
  const [quickCode, setQuickCode] = useState("");
  const [quickFee, setQuickFee] = useState("25000");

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
    () => stages.filter((s) => s.scope === "LEAD").sort((a, b) => a.order - b.order),
    [stages],
  );

  const renderQuickTrigger = (kind: QuickKind, label: string) =>
    isAdmin ? (
      <button
        type="button"
        onClick={() => {
          setQuickName("");
          setQuickCode("");
          setQuickFee("25000");
          setQuickKind(kind);
        }}
        className="text-[11px] font-medium text-forest hover:underline inline-flex items-center gap-0.5"
      >
        <Icon name="plus" size={11} />
        <span>{label}</span>
      </button>
    ) : null;

  const handleQuickSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickName.trim() || !quickKind) return;
    const generatedCode = (quickCode.trim() || quickName.trim())
      .toUpperCase()
      .replace(/[^A-Z0-9_]+/g, "_");

    if (quickKind === "category") {
      const created = await createCategory.mutateAsync({ name: quickName.trim(), code: generatedCode });
      setValue("categoryId", created.id);
    } else if (quickKind === "service") {
      const catId = selectedCategoryId || activeCategories[0]?.id || "cat-gst";
      const created = await createService.mutateAsync({
        categoryId: catId,
        name: quickName.trim(),
        code: generatedCode,
        defaultFeeInr: Number(quickFee) || 20000,
      });
      setValue("serviceId", created.id);
      setValue("serviceCategory", created.name);
      setValue("estimatedValueInr", created.defaultFeeInr);
    } else if (quickKind === "source") {
      const created = await createLeadSource.mutateAsync({
        name: quickName.trim(),
        code: generatedCode,
        colorHex: "#1B3B2B",
      });
      setValue("source", created.code);
      setValue("subSource", "");
    } else if (quickKind === "subSource") {
      const created = await createSubSource.mutateAsync({
        sourceCode: selectedSourceCode || "WEBSITE",
        name: quickName.trim(),
        code: generatedCode,
      });
      setValue("subSource", created.name);
    } else if (quickKind === "stage") {
      const created = await addPipelineStage.mutateAsync({
        name: quickName.trim(),
        scope: "LEAD",
        colorTone: "lime",
        notifyOnEntry: false,
      });
      setValue("stageId", created.id);
    }

    setQuickKind(null);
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

      <FormField label="Lead Sub-Source">
        <div className="space-y-1">
          <div className="flex justify-end">{renderQuickTrigger("subSource", "Add Sub-Source")}</div>
          <Controller
            name="subSource"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value ?? ""}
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
        <form onSubmit={handleQuickSave} className="space-y-3.5">
          <FormField label="Display Name" required>
            <Input
              required
              value={quickName}
              onChange={(e) => setQuickName(e.target.value)}
              placeholder="Enter label..."
            />
          </FormField>

          {quickKind !== "stage" && (
            <FormField label="Code (Optional)">
              <Input
                value={quickCode}
                onChange={(e) => setQuickCode(e.target.value)}
                placeholder="AUTO_GENERATED"
                className="font-mono uppercase"
              />
            </FormField>
          )}

          {quickKind === "service" && (
            <FormField label="Default Est. Fee (INR)">
              <Input
                type="number"
                value={quickFee}
                onChange={(e) => setQuickFee(e.target.value)}
                className="tabular-metrics"
              />
            </FormField>
          )}

          <div className="flex justify-end gap-2 border-t border-line pt-3">
            <Button variant="ghost" onClick={() => setQuickKind(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="lime">
              Save &amp; Select
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
