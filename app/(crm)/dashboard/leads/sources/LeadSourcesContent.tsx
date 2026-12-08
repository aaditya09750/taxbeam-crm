"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  useCatalogMutations,
  useDebounce,
  useLeadSourcesQuery,
  useLeadSubSourcesQuery,
  useLeadSuiteMutations,
  useLeadsQuery,
} from "@/hooks";
import { cn, formatCurrencyInr } from "@/lib";
import {
  leadSourceSchema,
  leadSubSourceSchema,
  type LeadSourceFormValues,
  type LeadSubSourceFormValues,
} from "@/lib/validations";
import type { LeadSourceConfig } from "@/types";
import {
  Button,
  DataTable,
  FilterBar,
  FormField,
  Icon,
  Input,
  KpiCard,
  Modal,
  SegmentTabs,
  StatusBadge,
  Switch,
  Tooltip,
  type DataColumn,
} from "@/components/ui";

const SOURCE_COLOR_PRESETS = ["#1B3B2B", "#D2EE39", "#0EA5E9", "#8B5CF6", "#F59E0B", "#E15B44"];

export function LeadSourcesContent() {
  const { data: sources = [] } = useLeadSourcesQuery();
  const { data: subSources = [] } = useLeadSubSourcesQuery();
  const { data: leads = [] } = useLeadsQuery();
  const { createLeadSource, toggleLeadSource } = useLeadSuiteMutations();
  const { updateLeadSource, deleteLeadSource, createSubSource, toggleSubSource, deleteSubSource } =
    useCatalogMutations();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceModalOpen, setSourceModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<LeadSourceConfig | null>(null);
  const [managingSubFor, setManagingSubFor] = useState<LeadSourceConfig | null>(null);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [subError, setSubError] = useState<string | null>(null);

  const debounced = useDebounce(search, 250);

  const sourceForm = useForm<LeadSourceFormValues>({
    resolver: zodResolver(leadSourceSchema),
    defaultValues: { name: "", code: "", colorHex: SOURCE_COLOR_PRESETS[0] },
  });

  const subForm = useForm<LeadSubSourceFormValues>({
    resolver: zodResolver(leadSubSourceSchema),
    defaultValues: { sourceCode: "", name: "", code: "" },
  });

  const selectedColor = sourceForm.watch("colorHex");

  const sourceMetrics = useMemo(() => {
    const map = new Map<string, { total: number; hot: number; converted: number; valueInr: number }>();
    for (const lead of leads) {
      const bucket = map.get(lead.source) ?? { total: 0, hot: 0, converted: 0, valueInr: 0 };
      bucket.total += 1;
      if (lead.temperature === "HOT") bucket.hot += 1;
      if (lead.convertedCustomerId) bucket.converted += 1;
      bucket.valueInr += lead.estimatedValueInr ?? 0;
      map.set(lead.source, bucket);
    }
    return map;
  }, [leads]);

  const filteredSources = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return sources.filter((src) => {
      if (statusFilter === "active" && !src.active) return false;
      if (statusFilter === "paused" && src.active) return false;
      if (!q) return true;
      return `${src.name} ${src.code}`.toLowerCase().includes(q);
    });
  }, [sources, debounced, statusFilter]);

  const openAddSource = () => {
    setEditingSource(null);
    setSourceError(null);
    sourceForm.reset({ name: "", code: "", colorHex: SOURCE_COLOR_PRESETS[0] });
    setSourceModalOpen(true);
  };

  const openEditSource = (src: LeadSourceConfig) => {
    setEditingSource(src);
    setSourceError(null);
    sourceForm.reset({ name: src.name, code: src.code, colorHex: src.colorHex });
    setSourceModalOpen(true);
  };

  const openSubSources = (src: LeadSourceConfig) => {
    setManagingSubFor(src);
    setSubError(null);
    subForm.reset({ sourceCode: src.code, name: "", code: "" });
  };

  const activeCount = sources.filter((s) => s.active).length;
  const totalConverted = leads.filter((l) => Boolean(l.convertedCustomerId)).length;

  const topChannel = useMemo(() => {
    let bestName = "—";
    let bestCount = -1;
    for (const src of sources) {
      const stats = sourceMetrics.get(src.code);
      if ((stats?.total ?? 0) > bestCount) {
        bestCount = stats?.total ?? 0;
        bestName = src.name;
      }
    }
    return bestName;
  }, [sources, sourceMetrics]);

  const activeSubList = managingSubFor ? subSources.filter((s) => s.sourceCode === managingSubFor.code) : [];

  const columns: DataColumn<LeadSourceConfig>[] = [
    {
      key: "source",
      header: "Source Channel",
      render: (row) => (
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="size-3.5 rounded-full shrink-0 border border-forest/20"
            style={{ backgroundColor: row.colorHex }}
          />
          <div className="min-w-0">
            <p className="font-medium text-ink truncate">{row.name}</p>
            <p className="text-[11px] font-mono text-muted">{row.code}</p>
          </div>
        </div>
      ),
    },
    {
      key: "subSources",
      header: "Sub-Sources",
      render: (row) => {
        const items = subSources.filter((s) => s.sourceCode === row.code);
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            {items.slice(0, 2).map((item) => (
              <span
                key={item.id}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-[11px]",
                  item.active
                    ? "border-line bg-surface-muted text-ink-soft"
                    : "border-line/50 bg-canvas text-subtle line-through",
                )}
              >
                {item.name}
              </span>
            ))}
            {items.length > 2 && <span className="text-[11px] text-muted">+{items.length - 2}</span>}
            <Button variant="ghost" size="sm" onClick={() => openSubSources(row)}>
              Manage ({items.length})
            </Button>
          </div>
        );
      },
    },
    {
      key: "leads",
      header: "Leads & Hot",
      render: (row) => {
        const stats = sourceMetrics.get(row.code) ?? { total: 0, hot: 0, converted: 0, valueInr: 0 };
        return (
          <div className="flex items-center gap-2 tabular-metrics">
            <span className="text-sm font-medium text-ink">{stats.total}</span>
            {stats.hot > 0 && <StatusBadge label={`${stats.hot} Hot`} tone="danger" dot={false} />}
          </div>
        );
      },
    },
    {
      key: "conversion",
      header: "Conversion & Pipeline",
      render: (row) => {
        const stats = sourceMetrics.get(row.code) ?? { total: 0, hot: 0, converted: 0, valueInr: 0 };
        const rate = stats.total > 0 ? Math.round((stats.converted / stats.total) * 100) : 0;
        return (
          <div className="tabular-metrics">
            <p className="text-xs font-medium text-ink">
              {stats.converted} won • {rate}%
            </p>
            <p className="text-[11px] text-muted">{formatCurrencyInr(stats.valueInr)}</p>
          </div>
        );
      },
    },
    {
      key: "actions",
      header: "Controls",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <Switch checked={row.active} onChange={() => toggleLeadSource.mutateAsync(row.id)} />
          <Tooltip content="Edit source">
            <Button variant="outline" size="sm" onClick={() => openEditSource(row)}>
              <Icon name="pencil" size={14} />
            </Button>
          </Tooltip>
          <Tooltip content="Delete source">
            <Button variant="danger" size="sm" onClick={() => deleteLeadSource.mutate(row.id)}>
              <Icon name="trash" size={14} />
            </Button>
          </Tooltip>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Lead Sources &amp; Channels</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Dynamically configure acquisition sources, sub-sources, conversion efficiency &amp; attribution.
          </p>
        </div>
        <Button variant="lime" size="sm" onClick={openAddSource}>
          <Icon name="plus" size={16} />
          <span>Add Lead Source</span>
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Configured Sources"
          value={sources.length}
          hint={`${activeCount} active channels`}
          icon="tag"
          active
          accent="lime"
        />
        <KpiCard
          label="Sub-Sources"
          value={subSources.length}
          hint="Tracked UTM & campaign legs"
          icon="git-branch"
          accent="neutral"
        />
        <KpiCard
          label="Top Channel"
          value={topChannel}
          hint="Highest lead volume"
          icon="trending-up"
          accent="positive"
        />
        <KpiCard
          label="Source Conversions"
          value={totalConverted}
          hint={`${leads.length > 0 ? Math.round((totalConverted / leads.length) * 100) : 0}% win rate`}
          icon="user-check"
          accent="positive"
        />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        onReset={() => {
          setSearch("");
          setStatusFilter("all");
        }}
        quickTabs={
          <SegmentTabs
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "all", label: "All Sources" },
              { value: "active", label: "Active Only" },
              { value: "paused", label: "Paused" },
            ]}
          />
        }
      />

      <DataTable
        data={filteredSources}
        columns={columns}
        getRowKey={(row) => row.id}
        emptyIcon="tag"
        renderMobileCard={(row) => {
          const stats = sourceMetrics.get(row.code) ?? { total: 0, hot: 0, converted: 0, valueInr: 0 };
          return (
            <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="size-3 rounded-full shrink-0" style={{ backgroundColor: row.colorHex }} />
                  <p className="text-sm font-medium text-ink truncate">{row.name}</p>
                </div>
                <Switch checked={row.active} onChange={() => toggleLeadSource.mutate(row.id)} />
              </div>
              <div className="flex items-center justify-between text-xs text-muted tabular-metrics">
                <span>
                  {stats.total} leads • {stats.converted} won
                </span>
                <div className="flex items-center gap-1.5">
                  <Button variant="outline" size="sm" onClick={() => openSubSources(row)}>
                    Sub-Sources
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => openEditSource(row)}>
                    <Icon name="pencil" size={14} />
                  </Button>
                </div>
              </div>
            </div>
          );
        }}
      />

      <Modal
        open={sourceModalOpen}
        onClose={() => setSourceModalOpen(false)}
        title={editingSource ? `Edit Source • ${editingSource.name}` : "Add Acquisition Lead Source"}
        subtitle="Active sources immediately populate Create Lead, Pipeline & Reporting dropdowns."
      >
        <form
          noValidate
          onSubmit={sourceForm.handleSubmit(async (values) => {
            setSourceError(null);
            const code = values.code.toUpperCase().replace(/[^A-Z0-9_]/g, "_");
            try {
              if (editingSource) {
                await updateLeadSource.mutateAsync({
                  id: editingSource.id,
                  patch: { name: values.name, code, colorHex: values.colorHex },
                });
              } else {
                await createLeadSource.mutateAsync({
                  name: values.name,
                  code,
                  colorHex: values.colorHex,
                });
              }
              setSourceModalOpen(false);
            } catch (err) {
              setSourceError(err instanceof Error ? err.message : "Could not save lead source.");
            }
          })}
          className="space-y-4"
        >
          {sourceError && (
            <div className="rounded-[13px] border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
              {sourceError}
            </div>
          )}

          <FormField label="Channel Name" required error={sourceForm.formState.errors.name?.message}>
            <Input
              hasError={Boolean(sourceForm.formState.errors.name)}
              {...sourceForm.register("name")}
              placeholder="e.g. LinkedIn Organic"
            />
          </FormField>

          <FormField
            label="Source Code"
            required
            error={sourceForm.formState.errors.code?.message}
            hint="Uppercase identifier used in imports & UTM attribution."
          >
            <Input
              hasError={Boolean(sourceForm.formState.errors.code)}
              {...sourceForm.register("code")}
              placeholder="e.g. LINKEDIN_ORG"
              className="font-mono uppercase"
            />
          </FormField>

          <FormField label="Badge Accent Color" error={sourceForm.formState.errors.colorHex?.message}>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {SOURCE_COLOR_PRESETS.map((hex) => {
                const active = selectedColor === hex;
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select color ${hex}`}
                    onClick={() => sourceForm.setValue("colorHex", hex)}
                    className={cn(
                      "grid size-8 place-items-center rounded-full border-2 transition-transform",
                      active ? "scale-110 border-forest ring-2 ring-lime" : "border-white shadow-xs",
                    )}
                    style={{ backgroundColor: hex }}
                  >
                    {active && <Icon name="check" size={13} className="text-white" />}
                  </button>
                );
              })}
            </div>
          </FormField>

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button variant="ghost" onClick={() => setSourceModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="lime" disabled={sourceForm.formState.isSubmitting}>
              {editingSource ? "Save Source" : "Create Source"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(managingSubFor)}
        onClose={() => setManagingSubFor(null)}
        title={managingSubFor ? `Sub-Sources • ${managingSubFor.name}` : "Manage Sub-Sources"}
        subtitle={managingSubFor ? `Configure campaign or referral tags under ${managingSubFor.code}` : ""}
      >
        {managingSubFor && (
          <div className="space-y-4">
            <form
              noValidate
              onSubmit={subForm.handleSubmit(async (values) => {
                setSubError(null);
                try {
                  await createSubSource.mutateAsync({
                    sourceCode: managingSubFor.code,
                    name: values.name,
                    code: values.code,
                  });
                  subForm.reset({ sourceCode: managingSubFor.code, name: "", code: "" });
                } catch (err) {
                  setSubError(err instanceof Error ? err.message : "Could not add sub-source.");
                }
              })}
              className="space-y-2 rounded-2xl border border-line bg-canvas/70 p-3"
            >
              {subError && <p className="text-xs text-danger">{subError}</p>}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
                  <Input
                    hasError={Boolean(subForm.formState.errors.name)}
                    {...subForm.register("name")}
                    placeholder="Sub-source label..."
                  />
                  {subForm.formState.errors.name?.message && (
                    <p className="mt-1 text-[11px] text-danger">{subForm.formState.errors.name.message}</p>
                  )}
                </div>
                <div>
                  <Input
                    hasError={Boolean(subForm.formState.errors.code)}
                    {...subForm.register("code")}
                    placeholder="CODE_TAG"
                    className="font-mono uppercase"
                  />
                  {subForm.formState.errors.code?.message && (
                    <p className="mt-1 text-[11px] text-danger">{subForm.formState.errors.code.message}</p>
                  )}
                </div>
                <Button type="submit" variant="lime" size="sm" disabled={subForm.formState.isSubmitting}>
                  <Icon name="plus" size={14} />
                  <span>Add Sub-Source</span>
                </Button>
              </div>
            </form>

            <div className="space-y-2">
              {activeSubList.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line p-4 text-center text-xs text-muted">
                  No sub-sources yet for {managingSubFor.name}.
                </p>
              ) : (
                activeSubList.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-ink truncate">{sub.name}</p>
                      <p className="text-[11px] font-mono text-muted">{sub.code}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Switch checked={sub.active} onChange={() => toggleSubSource.mutate(sub.id)} />
                      <Button variant="danger" size="sm" onClick={() => deleteSubSource.mutate(sub.id)}>
                        <Icon name="trash" size={14} />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
