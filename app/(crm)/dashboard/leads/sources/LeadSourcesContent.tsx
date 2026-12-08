"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  useDebounce,
  useLeadSourcesQuery,
  useLeadSubSourcesQuery,
  useLeadSuiteMutations,
  useLeadsQuery,
} from "@/hooks";
import { cn, formatCurrencyInr } from "@/lib";
import { leadSourceSchema, type LeadSourceFormValues } from "@/lib/validations";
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
  type DataColumn,
} from "@/components/ui";

const SOURCE_COLOR_PRESETS = ["#1B3B2B", "#D2EE39", "#0EA5E9", "#8B5CF6", "#F59E0B", "#E15B44"];

export function LeadSourcesContent() {
  const { data: sources = [] } = useLeadSourcesQuery();
  const { data: subSources = [] } = useLeadSubSourcesQuery();
  const { data: leads = [] } = useLeadsQuery();
  const { createLeadSource, toggleLeadSource } = useLeadSuiteMutations();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);

  const debounced = useDebounce(search, 250);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LeadSourceFormValues>({
    resolver: zodResolver(leadSourceSchema),
    defaultValues: {
      name: "",
      code: "",
      colorHex: SOURCE_COLOR_PRESETS[0],
    },
  });

  const selectedColor = watch("colorHex");

  const sourceMetrics = useMemo(() => {
    const map = new Map<
      string,
      { total: number; hot: number; converted: number; valueInr: number }
    >();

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

  const totalConverted = leads.filter((l) => Boolean(l.convertedCustomerId)).length;
  const activeCount = sources.filter((s) => s.active).length;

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

  const onSubmit = async (values: LeadSourceFormValues) => {
    await createLeadSource.mutateAsync({
      name: values.name,
      code: values.code.toUpperCase().replace(/[^A-Z0-9_]/g, "_"),
      colorHex: values.colorHex,
    });
    reset({ name: "", code: "", colorHex: SOURCE_COLOR_PRESETS[0] });
    setAddOpen(false);
  };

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
      header: "Tracked Sub-Sources",
      render: (row) => {
        const items = subSources.filter((s) => s.sourceCode === row.code);
        if (items.length === 0) {
          return <span className="text-xs text-muted">Direct channel</span>;
        }
        return (
          <div className="flex flex-wrap gap-1.5">
            {items.map((item) => (
              <span
                key={item.id}
                className="rounded-full border border-line bg-surface-muted px-2.5 py-0.5 text-[11px] text-ink-soft"
              >
                {item.name}
              </span>
            ))}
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
      key: "status",
      header: "Status",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <StatusBadge label={row.active ? "Active" : "Paused"} tone={row.active ? "positive" : "neutral"} />
          <Switch checked={row.active} onChange={() => toggleLeadSource.mutateAsync(row.id)} />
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
            Track acquisition sources, sub-sources, conversion efficiency, and pipeline contribution.
          </p>
        </div>
        <Button variant="lime" size="sm" onClick={() => setAddOpen(true)}>
          <Icon name="plus" size={16} />
          <span>Add Lead Source</span>
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Configured Sources" value={sources.length} hint={`${activeCount} active channels`} icon="tag" active accent="lime" />
        <KpiCard label="Tracked Leads" value={leads.length} hint="Across all sources" icon="users" accent="neutral" />
        <KpiCard label="Top Channel" value={topChannel} hint="Highest lead volume" icon="trending-up" accent="positive" />
        <KpiCard
          label="Source Conversions"
          value={totalConverted}
          hint={`${leads.length > 0 ? Math.round((totalConverted / leads.length) * 100) : 0}% overall win rate`}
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
                <span>{stats.total} leads • {stats.converted} won</span>
                <span className="font-medium text-ink">{formatCurrencyInr(stats.valueInr)}</span>
              </div>
            </div>
          );
        }}
      />

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Acquisition Lead Source"
        subtitle="Create a clean source code for inquiry attribution & sub-source reporting."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Channel Name" required error={errors.name?.message}>
            <Input {...register("name")} placeholder="e.g. LinkedIn Organic" />
          </FormField>

          <FormField
            label="Source Code"
            required
            error={errors.code?.message}
            hint="Uppercase identifier used in imports & UTM attribution."
          >
            <Input {...register("code")} placeholder="e.g. LINKEDIN_ORG" className="font-mono uppercase" />
          </FormField>

          <FormField label="Badge Accent Color" error={errors.colorHex?.message}>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {SOURCE_COLOR_PRESETS.map((hex) => {
                const active = selectedColor === hex;
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select color ${hex}`}
                    onClick={() => setValue("colorHex", hex)}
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
            <Button variant="ghost" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="lime" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Source"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
