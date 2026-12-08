"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useCatalogMutations, useServiceCategoriesQuery, useTaxServicesQuery } from "@/hooks";
import { formatCurrencyInr } from "@/lib";
import {
  serviceCategorySchema,
  taxServiceSchema,
  type ServiceCategoryFormValues,
  type TaxServiceFormValues,
} from "@/lib/validations";
import type { ServiceCategoryConfig, TaxServiceConfig } from "@/types";
import { Button, FormField, Icon, Input, Modal, Select, StatusBadge, Switch, Tooltip } from "@/components/ui";

export function CategoriesServicesPanel() {
  const { data: categories = [] } = useServiceCategoriesQuery();
  const { data: services = [] } = useTaxServicesQuery();
  const {
    createCategory,
    updateCategory,
    toggleCategory,
    reorderCategory,
    deleteCategory,
    createService,
    updateService,
    toggleService,
    deleteService,
  } = useCatalogMutations();

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<ServiceCategoryConfig | null>(null);
  const [srvModalOpen, setSrvModalOpen] = useState(false);
  const [editingSrv, setEditingSrv] = useState<TaxServiceConfig | null>(null);

  const catForm = useForm<ServiceCategoryFormValues>({
    resolver: zodResolver(serviceCategorySchema),
    defaultValues: { name: "", code: "", description: "" },
  });

  const srvForm = useForm<TaxServiceFormValues>({
    resolver: zodResolver(taxServiceSchema),
    defaultValues: { categoryId: "", name: "", code: "", defaultFeeInr: 18000 },
  });

  const catNameById = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c.name])), [categories]);

  const visibleServices = useMemo(() => {
    if (categoryFilter === "all") return services;
    return services.filter((s) => s.categoryId === categoryFilter);
  }, [services, categoryFilter]);

  const openAddCategory = () => {
    setEditingCat(null);
    catForm.reset({ name: "", code: "", description: "" });
    setCatModalOpen(true);
  };

  const openEditCategory = (cat: ServiceCategoryConfig) => {
    setEditingCat(cat);
    catForm.reset({ name: cat.name, code: cat.code, description: cat.description ?? "" });
    setCatModalOpen(true);
  };

  const openAddService = () => {
    setEditingSrv(null);
    srvForm.reset({
      categoryId: categories[0]?.id ?? "",
      name: "",
      code: "",
      defaultFeeInr: 20000,
    });
    setSrvModalOpen(true);
  };

  const openEditService = (srv: TaxServiceConfig) => {
    setEditingSrv(srv);
    srvForm.reset({
      categoryId: srv.categoryId,
      name: srv.name,
      code: srv.code,
      defaultFeeInr: srv.defaultFeeInr,
    });
    setSrvModalOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-medium text-ink">Tax Service Categories</h2>
              <p className="text-xs text-muted">Top-level compliance groups visible across lead capture</p>
            </div>
            <Button variant="lime" size="sm" onClick={openAddCategory}>
              <Icon name="plus" size={14} />
              <span>Add Category</span>
            </Button>
          </div>

          <div className="space-y-2">
            {categories.map((cat, idx) => {
              const count = services.filter((s) => s.categoryId === cat.id).length;
              return (
                <div
                  key={cat.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-canvas/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-muted">#{idx + 1}</span>
                      <p className="text-xs sm:text-sm font-medium text-ink truncate">{cat.name}</p>
                      <StatusBadge label={`${count} services`} tone="neutral" dot={false} />
                    </div>
                    <p className="text-[11px] font-mono text-muted pl-6">{cat.code}</p>
                  </div>

                  <div className="flex items-center gap-1">
                    <Switch checked={cat.active} onChange={() => toggleCategory.mutate(cat.id)} />
                    <Tooltip content="Move up" disabled={idx === 0}>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={idx === 0}
                        onClick={() => reorderCategory.mutate({ id: cat.id, direction: "up" })}
                      >
                        <Icon name="arrow-up" size={14} />
                      </Button>
                    </Tooltip>
                    <Tooltip content="Move down" disabled={idx === categories.length - 1}>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={idx === categories.length - 1}
                        onClick={() => reorderCategory.mutate({ id: cat.id, direction: "down" })}
                      >
                        <Icon name="arrow-down" size={14} />
                      </Button>
                    </Tooltip>
                    <Tooltip content="Edit category">
                      <Button variant="outline" size="sm" onClick={() => openEditCategory(cat)}>
                        <Icon name="pencil" size={14} />
                      </Button>
                    </Tooltip>
                    <Tooltip content="Delete category">
                      <Button variant="danger" size="sm" onClick={() => deleteCategory.mutate(cat.id)}>
                        <Icon name="trash" size={14} />
                      </Button>
                    </Tooltip>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-medium text-ink">Tax Services &amp; Fee Catalog</h2>
              <p className="text-xs text-muted">Dynamic services under each category with default INR pricing</p>
            </div>
            <Button variant="lime" size="sm" onClick={openAddService} disabled={categories.length === 0}>
              <Icon name="plus" size={14} />
              <span>Add Service</span>
            </Button>
          </div>

          <div className="w-full sm:w-64">
            <Select
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={[
                { value: "all", label: "All Categories" },
                ...categories.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
          </div>

          <div className="space-y-2 max-h-[420px] overflow-y-auto scrollbar-thin pr-1">
            {visibleServices.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line p-5 text-center text-xs text-muted">
                No services configured under this category yet.
              </p>
            ) : (
              visibleServices.map((srv) => (
                <div
                  key={srv.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-canvas/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs sm:text-sm font-medium text-ink truncate">{srv.name}</p>
                      <StatusBadge label={formatCurrencyInr(srv.defaultFeeInr)} tone="lime" dot={false} />
                    </div>
                    <p className="text-[11px] text-muted truncate">
                      {catNameById[srv.categoryId] ?? "Category"} • <span className="font-mono">{srv.code}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <Switch checked={srv.active} onChange={() => toggleService.mutate(srv.id)} />
                    <Tooltip content="Edit service">
                      <Button variant="outline" size="sm" onClick={() => openEditService(srv)}>
                        <Icon name="pencil" size={14} />
                      </Button>
                    </Tooltip>
                    <Tooltip content="Delete service">
                      <Button variant="danger" size="sm" onClick={() => deleteService.mutate(srv.id)}>
                        <Icon name="trash" size={14} />
                      </Button>
                    </Tooltip>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? "Edit Service Category" : "Add Service Category"}
        subtitle="Changes immediately reflect across all Lead creation & filter dropdowns."
      >
        <form
          onSubmit={catForm.handleSubmit(async (values) => {
            if (editingCat) {
              await updateCategory.mutateAsync({ id: editingCat.id, patch: values });
            } else {
              await createCategory.mutateAsync(values);
            }
            setCatModalOpen(false);
          })}
          className="space-y-4"
        >
          <FormField label="Category Name" required error={catForm.formState.errors.name?.message}>
            <Input {...catForm.register("name")} placeholder="e.g. International Taxation & FEMA" />
          </FormField>
          <FormField label="Category Code" required error={catForm.formState.errors.code?.message}>
            <Input {...catForm.register("code")} placeholder="e.g. INTL_TAX" className="font-mono uppercase" />
          </FormField>
          <FormField label="Description">
            <Input {...catForm.register("description")} placeholder="Short advisory scope..." />
          </FormField>
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button variant="ghost" onClick={() => setCatModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="lime" disabled={catForm.formState.isSubmitting}>
              {editingCat ? "Save Category" : "Create Category"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={srvModalOpen}
        onClose={() => setSrvModalOpen(false)}
        title={editingSrv ? "Edit Tax Service" : "Add Tax Service"}
        subtitle="Configure billable Tax Beam service & default estimated value."
      >
        <form
          onSubmit={srvForm.handleSubmit(async (values) => {
            if (editingSrv) {
              await updateService.mutateAsync({ id: editingSrv.id, patch: values });
            } else {
              await createService.mutateAsync(values);
            }
            setSrvModalOpen(false);
          })}
          className="space-y-4"
        >
          <FormField label="Parent Category" required error={srvForm.formState.errors.categoryId?.message}>
            <Controller
              name="categoryId"
              control={srvForm.control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={field.onChange}
                  options={categories.map((c) => ({ value: c.id, label: c.name }))}
                />
              )}
            />
          </FormField>
          <FormField label="Service Name" required error={srvForm.formState.errors.name?.message}>
            <Input {...srvForm.register("name")} placeholder="e.g. IEC & Export LUT Registration" />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Service Code" required error={srvForm.formState.errors.code?.message}>
              <Input {...srvForm.register("code")} placeholder="e.g. IEC_LUT" className="font-mono uppercase" />
            </FormField>
            <FormField label="Default Est. Fee (INR)" required error={srvForm.formState.errors.defaultFeeInr?.message}>
              <Input
                type="number"
                {...srvForm.register("defaultFeeInr", { valueAsNumber: true })}
                placeholder="25000"
                className="tabular-metrics"
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button variant="ghost" onClick={() => setSrvModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="lime" disabled={srvForm.formState.isSubmitting}>
              {editingSrv ? "Save Service" : "Add Service"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
