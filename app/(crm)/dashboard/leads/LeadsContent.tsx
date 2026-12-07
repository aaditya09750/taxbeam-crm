"use client";

import { useMemo, useState } from "react";
import { LEAD_SOURCE_OPTIONS } from "@/constants";
import { useDebounce, useLeadsQuery, useStagesQuery } from "@/hooks";
import { exportRowsToCsv, formatIstDateTime } from "@/lib";
import type { Lead } from "@/types";
import { ClickToCallButton } from "@/components/shared";
import {
  Button,
  DataTable,
  FilterBar,
  Icon,
  KpiCard,
  SegmentTabs,
  Select,
  StatusBadge,
  type DataColumn,
} from "@/components/ui";
import { LeadDetailDrawer } from "@/components/modules/leads/LeadDetailDrawer";
import { LeadFormModal } from "@/components/modules/leads/LeadFormModal";

export function LeadsContent() {
  const { data: leads = [] } = useLeadsQuery();
  const { data: stages = [] } = useStagesQuery();
  const [search, setSearch] = useState("");
  const [quickFilter, setQuickFilter] = useState("all");
  const [stageFilter, setStageFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const debouncedQuery = useDebounce(search, 300);
  const leadStages = stages.filter((s) => s.scope === "LEAD");
  const stageNameById = Object.fromEntries(leadStages.map((s) => [s.id, s.name]));

  const filteredLeads = useMemo(() => {
    const q = debouncedQuery.toLowerCase().trim();
    return leads.filter((lead) => {
      if (quickFilter === "hot" && lead.temperature !== "HOT") return false;
      if (quickFilter === "unassigned" && lead.assignedToId !== null) return false;
      if (stageFilter !== "all" && lead.stageId !== stageFilter) return false;
      if (sourceFilter !== "all" && lead.source !== sourceFilter) return false;
      if (!q) return true;
      return `${lead.fullName} ${lead.businessName} ${lead.email} ${lead.phone} ${lead.serviceCategory}`
        .toLowerCase()
        .includes(q);
    });
  }, [leads, debouncedQuery, quickFilter, stageFilter, sourceFilter]);

  const columns: DataColumn<Lead>[] = [
    {
      key: "lead",
      header: "Lead & Business",
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">{row.fullName}</p>
          <p className="text-xs text-muted truncate">{row.businessName}</p>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contact",
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-ink tabular-metrics">{row.phone}</p>
          <p className="text-muted truncate max-w-[180px]">{row.email}</p>
        </div>
      ),
    },
    {
      key: "stage",
      header: "Pipeline Stage",
      render: (row) => <StatusBadge label={stageNameById[row.stageId] ?? "Stage"} tone="lime" />,
    },
    {
      key: "owner",
      header: "Assigned To",
      render: (row) => <span className="text-xs font-medium text-ink-soft">{row.assignedToName ?? "Unassigned"}</span>,
    },
    {
      key: "followup",
      header: "Next Follow-Up",
      render: (row) => (
        <span className="text-xs text-muted tabular-metrics">{formatIstDateTime(row.nextFollowUpAt)}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          <ClickToCallButton
            entityType="LEAD"
            entityId={row.id}
            entityName={row.fullName}
            phoneNumber={row.phone}
            compact
          />
          <Button size="sm" variant="outline" onClick={() => setSelectedLead(row)}>
            View
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header matching Unified LMS action strip in TaxBEAM Light Green pill style */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">All Leads</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Capture inquiries, assign sales executives, click-to-call, and track pipeline progression.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
                  Stage: stageNameById[l.stageId] ?? "",
                  Owner: l.assignedToName ?? "Unassigned",
                })),
              )
            }
          >
            <Icon name="download" size={14} />
            <span>Export</span>
          </Button>
          <Button variant="lime" onClick={() => setAddOpen(true)} className="w-full sm:w-auto">
            <Icon name="plus" size={16} />
            <span>Add Lead</span>
          </Button>
        </div>
      </header>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        onReset={() => {
          setSearch("");
          setQuickFilter("all");
          setStageFilter("all");
          setSourceFilter("all");
        }}
        quickTabs={
          <SegmentTabs
            value={quickFilter}
            onChange={setQuickFilter}
            options={[
              { value: "all", label: "All Leads" },
              { value: "hot", label: "Hot Leads" },
              { value: "unassigned", label: "Unassigned" },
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
                ...LEAD_SOURCE_OPTIONS.map((s) => ({ value: s.value, label: s.label })),
              ]}
            />
          </>
        }
      />

      {/* Unified LMS 5-Card KPI Strip */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <KpiCard label="Total Leads" value={leads.length} accent="lime" active />
        <KpiCard label="New Leads" value={leads.filter((l) => l.stageId === "stg-lead-new").length} />
        <KpiCard
          label="Qualified"
          value={leads.filter((l) => l.stageId === "stg-lead-qualified").length}
          accent="positive"
        />
        <KpiCard
          label="Proposal Sent"
          value={leads.filter((l) => l.stageId === "stg-lead-proposal").length}
          accent="warning"
        />
        <KpiCard
          label="Unassigned"
          value={leads.filter((l) => !l.assignedToId).length}
          accent="danger"
          className="col-span-2 md:col-span-1"
        />
      </section>

      <DataTable
        data={filteredLeads}
        columns={columns}
        getRowKey={(row) => row.id}
        emptyIcon={leads.length > 0 ? "search-x" : "users"}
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
              className="flex items-center justify-between gap-2 pt-1 border-t border-line/60"
              onClick={(e) => e.stopPropagation()}
            >
              <ClickToCallButton
                entityType="LEAD"
                entityId={row.id}
                entityName={row.fullName}
                phoneNumber={row.phone}
              />
              <Button size="sm" variant="outline" onClick={() => setSelectedLead(row)}>
                Open Details
              </Button>
            </div>
          </div>
        )}
      />

      <LeadDetailDrawer lead={selectedLead} onClose={() => setSelectedLead(null)} />
      <LeadFormModal open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}
