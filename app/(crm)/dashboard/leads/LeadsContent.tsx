"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import {
  useDebounce,
  useLeadSourcesQuery,
  useLeadsQuery,
  useLeadSuiteMutations,
  useSavedLeadViewsQuery,
  useStagesQuery,
  useTaxServicesQuery,
  useUsersQuery,
} from "@/hooks";
import { cn, exportRowsToCsv, formatCurrencyInr, formatIstDateTime } from "@/lib";
import type { Lead } from "@/types";
import { ClickToCallButton } from "@/components/shared";
import {
  BulkReassignModal,
  ConvertLeadModal,
  LeadCardGrid,
  LeadDetailDrawer,
  LeadFormModal,
  LeadImportModal,
} from "@/components/modules/leads";
import {
  Button,
  DataTable,
  DateTimePicker,
  EmptyState,
  FilterBar,
  Icon,
  KpiCard,
  ModuleSkeleton,
  SegmentTabs,
  Select,
  StatusBadge,
  type DataColumn,
} from "@/components/ui";

export function LeadsContent() {
  const { data: leads = [], isLoading, isError, error, refetch } = useLeadsQuery();
  const { data: stages = [] } = useStagesQuery();
  const { data: users = [] } = useUsersQuery();
  const { data: sources = [] } = useLeadSourcesQuery();
  const { data: services = [] } = useTaxServicesQuery();
  const { data: savedViews = [] } = useSavedLeadViewsQuery();
  const { bulkUpdateLeadStage, deleteLeads } = useLeadSuiteMutations();

  const [search, setSearch] = useState("");
  const [quickFilter, setQuickFilter] = useState("all");
  const [stageFilter, setStageFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [tempFilter, setTempFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [convertingLead, setConvertingLead] = useState<Lead | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);

  const debouncedQuery = useDebounce(search, 300);

  const leadStages = useMemo(() => stages.filter((s) => s.scope === "LEAD"), [stages]);
  const stageNameById = useMemo(
    () => Object.fromEntries(leadStages.map((s) => [s.id, s.name])),
    [leadStages],
  );

  const newLeadStageId = useMemo(
    () => leadStages.find((s) => s.isDefault || s.slug === "new-lead")?.id ?? leadStages[0]?.id ?? "",
    [leadStages],
  );
  const qualifiedStageId = useMemo(
    () => leadStages.find((s) => s.slug === "qualified" || /qualified/i.test(s.name))?.id ?? "",
    [leadStages],
  );
  const proposalStageId = useMemo(
    () => leadStages.find((s) => s.slug === "proposal-sent" || /proposal/i.test(s.name))?.id ?? "",
    [leadStages],
  );

  const filteredLeads = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      if (quickFilter === "hot" && lead.temperature !== "HOT") return false;
      if (quickFilter === "unassigned" && lead.assignedToId) return false;
      if (quickFilter === "converted" && !lead.convertedCustomerId) return false;
      if (stageFilter !== "all" && lead.stageId !== stageFilter) return false;
      if (sourceFilter !== "all" && lead.source !== sourceFilter) return false;
      if (serviceFilter !== "all" && lead.serviceCategory !== serviceFilter) return false;
      if (tempFilter !== "all" && lead.temperature !== tempFilter) return false;
      if (ownerFilter !== "all" && (lead.assignedToId ?? "unassigned") !== ownerFilter) return false;
      if (dateFrom && lead.createdAt.slice(0, 10) < dateFrom.slice(0, 10)) return false;
      if (!q) return true;
      return `${lead.fullName} ${lead.businessName} ${lead.email} ${lead.phone} ${lead.serviceCategory} ${(lead.tags ?? []).join(" ")}`
        .toLowerCase()
        .includes(q);
    });
  }, [leads, debouncedQuery, quickFilter, stageFilter, sourceFilter, serviceFilter, tempFilter, ownerFilter, dateFrom]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredLeads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredLeads.map((l) => l.id));
    }
  };

  const columns: DataColumn<Lead>[] = [
    {
      key: "select",
      header: "Sel",
      widthClass: "w-10",
      render: (row) => (
        <button
          type="button"
          aria-label={`Select ${row.fullName}`}
          onClick={(e) => {
            e.stopPropagation();
            toggleSelect(row.id);
          }}
          className={cn(
            "grid size-5 place-items-center rounded-md border transition-colors",
            selectedIds.includes(row.id) ? "border-olive-stroke bg-lime text-ink" : "border-line-strong bg-surface",
          )}
        >
          {selectedIds.includes(row.id) && <Icon name="check" size={13} />}
        </button>
      ),
    },
    {
      key: "lead",
      header: "Contact & Business",
      render: (row) => (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Link
              href={`${APP_ROUTES.LEADS}/${row.id}`}
              onClick={(e) => e.stopPropagation()}
              className="font-medium text-ink hover:text-forest hover:underline truncate"
            >
              {row.fullName}
            </Link>
            <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-forest tabular-metrics">
              {row.leadScore ?? 60}
            </span>
          </div>
          <p className="text-xs text-muted truncate">
            {row.leadCode} • {row.businessName}
          </p>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Phone & Email",
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-ink-soft tabular-metrics">{row.phone}</p>
          <p className="text-muted truncate max-w-[180px]">{row.email}</p>
        </div>
      ),
    },
    {
      key: "service",
      header: "Tax Service",
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-ink">{row.serviceCategory}</p>
          <p className="text-forest tabular-metrics">{formatCurrencyInr(row.estimatedValueInr)}</p>
        </div>
      ),
    },
    {
      key: "stage",
      header: "Stage & Temp",
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge label={stageNameById[row.stageId] ?? "New Lead"} tone="lime" />
          <StatusBadge
            label={row.temperature}
            tone={row.temperature === "HOT" ? "danger" : row.temperature === "WARM" ? "warning" : "neutral"}
            dot={false}
          />
        </div>
      ),
    },
    {
      key: "owner",
      header: "Assigned To",
      render: (row) => <span className="text-xs text-ink-soft">{row.assignedToName ?? "Unassigned"}</span>,
    },
    {
      key: "action",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <ClickToCallButton
            entityType="LEAD"
            entityId={row.id}
            entityName={row.fullName}
            phoneNumber={row.phone}
            compact
          />
          {!row.convertedCustomerId && (
            <Button size="sm" variant="outline" onClick={() => setConvertingLead(row)}>
              Convert
            </Button>
          )}
          <Link href={`${APP_ROUTES.LEADS}/${row.id}`}>
            <Button size="sm" variant="ghost">
              Profile
            </Button>
          </Link>
        </div>
      ),
    },
  ];

  const resetAll = () => {
    setSearch("");
    setQuickFilter("all");
    setStageFilter("all");
    setSourceFilter("all");
    setServiceFilter("all");
    setTempFilter("all");
    setOwnerFilter("all");
    setDateFrom("");
  };

  const handleLeadCreated = (created: Lead) => {
    const isHiddenByFilters =
      Boolean(search.trim()) ||
      (quickFilter === "hot" && created.temperature !== "HOT") ||
      (quickFilter === "unassigned" && Boolean(created.assignedToId)) ||
      (quickFilter === "converted" && !created.convertedCustomerId) ||
      (stageFilter !== "all" && created.stageId !== stageFilter) ||
      (sourceFilter !== "all" && created.source !== sourceFilter) ||
      (serviceFilter !== "all" && created.serviceCategory !== serviceFilter) ||
      (tempFilter !== "all" && created.temperature !== tempFilter) ||
      (ownerFilter !== "all" && (created.assignedToId ?? "unassigned") !== ownerFilter) ||
      Boolean(dateFrom && created.createdAt.slice(0, 10) < dateFrom.slice(0, 10));

    if (isHiddenByFilters) {
      resetAll();
    }
  };

  if (isLoading && leads.length === 0) {
    return <ModuleSkeleton />;
  }

  if (isError && leads.length === 0) {
    return (
      <EmptyState
        title="Unable to load leads"
        description={error instanceof Error ? error.message : "Verify your session or network connection and retry."}
        icon="info"
        action={
          <Button variant="lime" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header matching Unified LMS action strip */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">All Leads</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Capture inquiries, score warmth, click-to-call, bulk reassign, and convert to Customer Portal.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <Icon name="refresh" size={14} />
            <span>Refresh</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
            <Icon name="upload" size={14} />
            <span>Import CSV</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => setReassignOpen(true)}>
            <Icon name="users" size={14} />
            <span>Reassign</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportRowsToCsv(
                "taxbeam-leads.csv",
                filteredLeads.map((l) => ({
                  Code: l.leadCode,
                  Name: l.fullName,
                  Business: l.businessName,
                  Phone: l.phone,
                  Email: l.email,
                  Service: l.serviceCategory,
                  Stage: stageNameById[l.stageId] ?? l.stageId,
                  Score: l.leadScore ?? 60,
                  Owner: l.assignedToName ?? "Unassigned",
                  Created: formatIstDateTime(l.createdAt),
                })),
              )
            }
          >
            <Icon name="download" size={14} />
            <span>Export</span>
          </Button>
          <Button variant="lime" size="sm" onClick={() => setAddOpen(true)}>
            <Icon name="plus" size={15} />
            <span>Add Lead</span>
          </Button>
        </div>
      </header>

      {/* Saved Views + View Mode Switcher Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted mr-1">Saved Views:</span>
          {savedViews.map((sv) => (
            <button
              key={sv.id}
              type="button"
              onClick={() => {
                setQuickFilter(sv.quickFilter);
                setStageFilter(sv.stageFilter);
                setSourceFilter(sv.sourceFilter);
                setTempFilter(sv.temperatureFilter);
              }}
              className="rounded-full border border-line-strong bg-surface px-3 py-1 text-xs font-medium text-ink-soft hover:border-lime-ring hover:bg-lime-tint"
            >
              {sv.name}
            </button>
          ))}
          <Link
            href={APP_ROUTES.LEADS_UNASSIGNED}
            className="rounded-full border border-coral/35 bg-coral-soft/60 px-3 py-1 text-xs font-medium text-danger hover:bg-coral-soft"
          >
            Unassigned Queue ({leads.filter((l) => !l.assignedToId).length})
          </Link>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-line bg-surface p-1">
          <button
            type="button"
            onClick={() => setViewMode("table")}
            aria-label="Table view"
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors",
              viewMode === "table" ? "bg-lime text-ink" : "text-muted hover:text-ink",
            )}
          >
            <Icon name="list" size={14} />
            <span>Table</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Card grid view"
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors",
              viewMode === "grid" ? "bg-lime text-ink" : "text-muted hover:text-ink",
            )}
          >
            <Icon name="layout-grid" size={14} />
            <span>Cards</span>
          </button>
        </div>
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        onReset={resetAll}
        quickTabs={
          <SegmentTabs
            value={quickFilter}
            onChange={setQuickFilter}
            options={[
              { value: "all", label: "All Leads" },
              { value: "hot", label: "Hot Leads" },
              { value: "unassigned", label: "Unassigned" },
              { value: "converted", label: "Converted" },
            ]}
          />
        }
        filters={
          <>
            <Select
              value={stageFilter}
              onChange={setStageFilter}
              options={[
                { value: "all", label: "All Stages" },
                ...leadStages.map((s) => ({ value: s.id, label: s.name })),
              ]}
            />
            <Select
              value={sourceFilter}
              onChange={setSourceFilter}
              options={[
                { value: "all", label: "All Sources" },
                ...sources.map((s) => ({
                  value: s.code,
                  label: s.active ? s.name : `${s.name} (Paused)`,
                })),
              ]}
            />
            <Select
              value={serviceFilter}
              onChange={setServiceFilter}
              options={[
                { value: "all", label: "All Services" },
                ...services.map((s) => ({
                  value: s.name,
                  label: s.active ? s.name : `${s.name} (Paused)`,
                })),
              ]}
            />
            <Select
              value={ownerFilter}
              onChange={setOwnerFilter}
              options={[
                { value: "all", label: "All Owners" },
                { value: "unassigned", label: "Unassigned" },
                ...users.filter((u) => u.active && u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name })),
              ]}
            />
            <DateTimePicker mode="date" value={dateFrom} onChange={setDateFrom} placeholder="Created from date..." />
          </>
        }
      />

      {/* Interactive 5-Card KPI Strip */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <div className="cursor-pointer" onClick={() => setQuickFilter("all")}>
          <KpiCard label="Total Leads" value={leads.length} icon="users" accent="lime" active={quickFilter === "all"} />
        </div>
        <div className="cursor-pointer" onClick={() => newLeadStageId && setStageFilter(newLeadStageId)}>
          <KpiCard
            label="New Leads"
            value={newLeadStageId ? leads.filter((l) => l.stageId === newLeadStageId).length : 0}
            icon="user-plus"
          />
        </div>
        <div className="cursor-pointer" onClick={() => qualifiedStageId && setStageFilter(qualifiedStageId)}>
          <KpiCard
            label="Qualified"
            value={qualifiedStageId ? leads.filter((l) => l.stageId === qualifiedStageId).length : 0}
            icon="check-circle"
            accent="positive"
          />
        </div>
        <div className="cursor-pointer" onClick={() => proposalStageId && setStageFilter(proposalStageId)}>
          <KpiCard
            label="Proposal Sent"
            value={proposalStageId ? leads.filter((l) => l.stageId === proposalStageId).length : 0}
            icon="file-text"
            accent="warning"
          />
        </div>
        <div className="col-span-2 md:col-span-1 cursor-pointer" onClick={() => setQuickFilter("unassigned")}>
          <KpiCard
            label="Unassigned"
            value={leads.filter((l) => !l.assignedToId).length}
            icon="users"
            accent="danger"
            active={quickFilter === "unassigned"}
          />
        </div>
      </section>

      {/* Bulk Multi-Select Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-lime-ring bg-lime-tint px-4 py-3 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="rounded-full bg-surface px-3 py-1 text-xs font-medium text-ink border border-line"
            >
              {selectedIds.length === filteredLeads.length ? "Clear All" : "Select All Filtered"}
            </button>
            <span className="text-xs font-medium text-forest tabular-metrics">
              {selectedIds.length} lead(s) selected
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setReassignOpen(true)}>
              Assign Owner
            </Button>
            <Select
              className="w-44"
              pill
              value=""
              placeholder="Move Stage..."
              onChange={(stageId) => {
                if (!stageId) return;
                bulkUpdateLeadStage.mutate({ leadIds: selectedIds, stageId });
                setSelectedIds([]);
              }}
              options={leadStages.map((s) => ({ value: s.id, label: s.name }))}
            />
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                deleteLeads.mutate(selectedIds);
                setSelectedIds([]);
              }}
            >
              <Icon name="trash" size={14} />
              <span>Delete</span>
            </Button>
          </div>
        </div>
      )}

      {viewMode === "grid" ? (
        filteredLeads.length === 0 ? (
          <EmptyState
            title={leads.length > 0 ? "No leads match current filters" : "No leads in pipeline yet"}
            description={
              leads.length > 0
                ? `${leads.length} lead(s) exist in CRM, but none match your active filters.`
                : "Create your first lead or import CSV rows to start tracking inquiries."
            }
            icon={leads.length > 0 ? "search-x" : "users"}
            action={
              leads.length > 0 ? (
                <Button variant="outline" size="sm" onClick={resetAll}>
                  Clear Active Filters
                </Button>
              ) : (
                <Button variant="lime" size="sm" onClick={() => setAddOpen(true)}>
                  Add Lead
                </Button>
              )
            }
          />
        ) : (
          <LeadCardGrid
            leads={filteredLeads}
            stageNameById={stageNameById}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onOpenDrawer={setSelectedLead}
            onConvert={setConvertingLead}
          />
        )
      ) : (
        <DataTable
          data={filteredLeads}
          columns={columns}
          getRowKey={(row) => row.id}
          emptyIcon={leads.length > 0 ? "search-x" : "users"}
          emptyTitle={leads.length > 0 ? "No leads match current filters" : "No leads in pipeline yet"}
          emptyDescription={
            leads.length > 0
              ? `${leads.length} lead(s) exist in CRM, but none match your active filters.`
              : "Create your first lead or import CSV rows to start tracking inquiries."
          }
          emptyAction={
            leads.length > 0 ? (
              <Button variant="outline" size="sm" onClick={resetAll}>
                Clear Active Filters
              </Button>
            ) : (
              <Button variant="lime" size="sm" onClick={() => setAddOpen(true)}>
                Add Lead
              </Button>
            )
          }
          onRowClick={(row) => setSelectedLead(row)}
          renderMobileCard={(row) => (
            <div
              onClick={() => setSelectedLead(row)}
              className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink truncate">{row.fullName}</p>
                  <p className="text-xs text-muted truncate">{row.businessName}</p>
                </div>
                <StatusBadge label={stageNameById[row.stageId] ?? "Stage"} tone="lime" />
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-muted">
                <span className="tabular-metrics">{row.phone}</span>
                <span>{row.assignedToName ?? "Unassigned"}</span>
              </div>
              <div
                className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line/60"
                onClick={(e) => e.stopPropagation()}
              >
                <ClickToCallButton
                  entityType="LEAD"
                  entityId={row.id}
                  entityName={row.fullName}
                  phoneNumber={row.phone}
                />
                <div className="flex items-center gap-1.5">
                  {!row.convertedCustomerId && (
                    <Button size="sm" variant="outline" onClick={() => setConvertingLead(row)}>
                      Convert
                    </Button>
                  )}
                  <Link href={`${APP_ROUTES.LEADS}/${row.id}`}>
                    <Button size="sm" variant="lime">
                      Profile
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          )}
        />
      )}

      <LeadDetailDrawer
        lead={selectedLead}
        onClose={() => setSelectedLead(null)}
        onEdit={(lead) => {
          setSelectedLead(null);
          setEditingLead(lead);
        }}
        onConvert={(lead) => {
          setSelectedLead(null);
          setConvertingLead(lead);
        }}
      />
      <LeadFormModal
        open={addOpen || !!editingLead}
        onClose={() => {
          setAddOpen(false);
          setEditingLead(null);
        }}
        editingLead={editingLead}
        onCreated={handleLeadCreated}
      />
      <ConvertLeadModal lead={convertingLead} onClose={() => setConvertingLead(null)} />
      <LeadImportModal open={importOpen} onClose={() => setImportOpen(false)} />
      <BulkReassignModal
        open={reassignOpen}
        onClose={() => setReassignOpen(false)}
        selectedLeadIds={selectedIds}
        onDone={() => setSelectedIds([])}
      />
    </div>
  );
}
