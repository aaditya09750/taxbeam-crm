"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import {
  useDebounce,
  useLeadSourcesQuery,
  useLeadsQuery,
  useLeadSuiteMutations,
  useStagesQuery,
  useUsersQuery,
} from "@/hooks";
import { cn, formatCurrencyInr, formatIstDateTime, toast } from "@/lib";
import type { Lead } from "@/types";
import { ClickToCallButton } from "@/components/shared";
import { BulkReassignModal, LeadFormModal } from "@/components/modules/leads";
import {
  Button,
  DataTable,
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

export function UnassignedLeadsContent() {
  const { data: leads = [], isLoading, isError, error, refetch } = useLeadsQuery();
  const { data: users = [] } = useUsersQuery();
  const { data: stages = [] } = useStagesQuery();
  const { data: sources = [] } = useLeadSourcesQuery();
  const { bulkAssignLeads } = useLeadSuiteMutations();

  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  const debounced = useDebounce(search, 250);

  const activeExecs = useMemo(
    () => users.filter((u) => u.active && u.role !== "CUSTOMER"),
    [users],
  );

  const execOptions = useMemo(
    () => [
      { value: "", label: "Assign executive..." },
      ...activeExecs.map((u) => ({ value: u.id, label: u.name })),
    ],
    [activeExecs],
  );

  const stageNames = useMemo(
    () => Object.fromEntries(stages.map((s) => [s.id, s.name])),
    [stages],
  );

  const unassignedLeads = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return leads.filter((lead) => {
      if (lead.assignedToId || lead.mergedIntoLeadId) return false;
      if (sourceFilter !== "all" && lead.source !== sourceFilter) return false;
      if (!q) return true;
      return `${lead.fullName} ${lead.businessName} ${lead.phone} ${lead.email} ${lead.serviceCategory}`
        .toLowerCase()
        .includes(q);
    });
  }, [leads, debounced, sourceFilter]);

  const hotUnassignedCount = unassignedLeads.filter((l) => l.temperature === "HOT").length;
  const totalPipelineValue = unassignedLeads.reduce((acc, l) => acc + (l.estimatedValueInr ?? 0), 0);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleRoundRobinAssign = async () => {
    if (activeExecs.length === 0 || unassignedLeads.length === 0) return;

    const buckets = new Map<string, string[]>();
    unassignedLeads.forEach((lead, index) => {
      const exec = activeExecs[index % activeExecs.length];
      const existing = buckets.get(exec.id) ?? [];
      existing.push(lead.id);
      buckets.set(exec.id, existing);
    });

    try {
      for (const [ownerId, leadIds] of buckets.entries()) {
        await bulkAssignLeads.mutateAsync({ leadIds, ownerId });
      }
      setSelectedIds([]);
      toast.success(`Round-robin assigned ${unassignedLeads.length} lead(s) across ${buckets.size} executives.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Round-robin assignment failed.");
    }
  };

  if (isLoading && leads.length === 0) {
    return <ModuleSkeleton />;
  }

  if (isError && leads.length === 0) {
    return (
      <EmptyState
        title="Unable to load unassigned queue"
        description={error instanceof Error ? error.message : "Verify your session and retry."}
        icon="info"
        action={
          <Button variant="lime" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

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
      header: "Unassigned Inquiry",
      render: (row) => (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Link
              href={`${APP_ROUTES.LEADS}/${row.id}`}
              className="font-medium text-ink hover:text-forest hover:underline truncate"
            >
              {row.fullName}
            </Link>
            <StatusBadge
              label={row.temperature}
              tone={row.temperature === "HOT" ? "danger" : row.temperature === "WARM" ? "warning" : "neutral"}
              dot={false}
            />
          </div>
          <p className="text-xs text-muted truncate">
            {row.leadCode} • {row.businessName} • {row.serviceCategory}
          </p>
        </div>
      ),
    },
    {
      key: "source",
      header: "Channel & Stage",
      render: (row) => (
        <div>
          <StatusBadge label={row.source} tone="neutral" dot={false} />
          <p className="mt-1 text-[11px] text-muted">{stageNames[row.stageId] ?? "New Inquiry"}</p>
        </div>
      ),
    },
    {
      key: "value",
      header: "Est. Fee",
      render: (row) => (
        <div className="tabular-metrics">
          <p className="text-sm font-medium text-ink">{formatCurrencyInr(row.estimatedValueInr ?? 0)}</p>
          <p className="text-[11px] text-muted">{formatIstDateTime(row.createdAt)}</p>
        </div>
      ),
    },
    {
      key: "assign",
      header: "Quick Assign",
      render: (row) => (
        <div className="w-44" onClick={(e) => e.stopPropagation()}>
          <Select
            options={execOptions}
            value=""
            onChange={(ownerId) => {
              if (ownerId) {
                bulkAssignLeads.mutate({ leadIds: [row.id], ownerId });
              }
            }}
            className="min-h-9 py-1.5 text-xs"
          />
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button variant="outline" size="sm" onClick={() => setEditingLead(row)}>
            <Icon name="pencil" size={14} />
          </Button>
          <ClickToCallButton
            entityType="LEAD"
            entityId={row.id}
            entityName={row.fullName}
            phoneNumber={row.phone}
            compact
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Unassigned / Queue Leads</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Assign inbound website, partner &amp; orphan inquiries immediately to protect response SLA.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={unassignedLeads.length === 0 || activeExecs.length === 0}
            onClick={handleRoundRobinAssign}
          >
            <Icon name="rotate-ccw" size={15} />
            <span>Round-Robin Assign ({unassignedLeads.length})</span>
          </Button>
          <Button variant="lime" size="sm" onClick={() => setBulkOpen(true)}>
            <Icon name="users" size={15} />
            <span>Bulk Reassign</span>
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Waiting Queue"
          value={unassignedLeads.length}
          hint="Needs immediate owner"
          icon="user-plus"
          active
          accent={unassignedLeads.length > 0 ? "warning" : "positive"}
        />
        <KpiCard
          label="Hot Unassigned"
          value={hotUnassignedCount}
          hint="High intent awaiting pickup"
          icon="flame"
          accent={hotUnassignedCount > 0 ? "danger" : "neutral"}
        />
        <KpiCard
          label="Queue Pipeline"
          value={formatCurrencyInr(totalPipelineValue)}
          hint="Potential fee revenue"
          icon="trending-up"
          accent="lime"
        />
        <KpiCard
          label="Active Executives"
          value={activeExecs.length}
          hint="Available for routing"
          icon="user-check"
          accent="positive"
        />
      </div>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lime-ring bg-lime-tint/70 px-4 py-2.5">
          <span className="text-xs sm:text-sm font-medium text-ink">
            {selectedIds.length} unassigned lead(s) selected
          </span>
          <div className="flex items-center gap-2">
            <Button variant="forest" size="sm" onClick={() => setBulkOpen(true)}>
              Assign Selected
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds([])}>
              Clear
            </Button>
          </div>
        </div>
      )}

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        onReset={() => {
          setSearch("");
          setSourceFilter("all");
        }}
        quickTabs={
          <SegmentTabs
            value={sourceFilter}
            onChange={setSourceFilter}
            options={[
              { value: "all", label: "All Sources" },
              ...sources.filter((s) => s.active).map((s) => ({ value: s.code, label: s.name })),
            ]}
          />
        }
      />

      <DataTable
        data={unassignedLeads}
        columns={columns}
        getRowKey={(row) => row.id}
        emptyIcon="check"
        renderMobileCard={(row) => (
          <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link href={`${APP_ROUTES.LEADS}/${row.id}`} className="text-sm font-medium text-ink truncate block">
                  {row.fullName}
                </Link>
                <p className="text-xs text-muted truncate">{row.businessName}</p>
              </div>
              <StatusBadge label={row.temperature} tone={row.temperature === "HOT" ? "danger" : "warning"} dot={false} />
            </div>
            <Select
              options={execOptions}
              value=""
              onChange={(ownerId) => ownerId && bulkAssignLeads.mutate({ leadIds: [row.id], ownerId })}
            />
          </div>
        )}
      />

      <LeadFormModal
        open={Boolean(editingLead)}
        editingLead={editingLead}
        onClose={() => setEditingLead(null)}
      />

      <BulkReassignModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        selectedLeadIds={selectedIds.length > 0 ? selectedIds : unassignedLeads.map((l) => l.id)}
        onDone={() => setSelectedIds([])}
      />
    </div>
  );
}
