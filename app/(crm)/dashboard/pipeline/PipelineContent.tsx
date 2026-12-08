"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import {
  useDebounce,
  useLeadMutations,
  useLeadSuiteMutations,
  useLeadsQuery,
  useStagesQuery,
  useTaxServicesQuery,
  useUsersQuery,
} from "@/hooks";
import { cn, formatCurrencyInr, toast } from "@/lib";
import { useSessionStore } from "@/stores";
import type { Lead, LeadTemperature } from "@/types";
import { ClickToCallButton, ScheduleFollowUpModal } from "@/components/shared";
import {
  Button,
  DateTimePicker,
  EmptyState,
  FormField,
  Icon,
  Input,
  KpiCard,
  Modal,
  ModuleSkeleton,
  SegmentTabs,
  Select,
  StatusBadge,
  Tooltip,
} from "@/components/ui";

const TEMPERATURE_COLUMNS: Array<{ key: LeadTemperature; label: string; dotClass: string }> = [
  { key: "HOT", label: "Hot Priority", dotClass: "bg-danger" },
  { key: "WARM", label: "Warm Engagement", dotClass: "bg-warning" },
  { key: "COLD", label: "Cold / Nurture", dotClass: "bg-subtle" },
];

interface UndoSnapshot {
  leadId: string;
  leadName: string;
  mode: "stage" | "temp";
  previousValue: string;
}

export function PipelineContent() {
  const { user } = useSessionStore();
  const isAdmin = user?.role === "SUPER_ADMIN";
  const { data: leads = [], isLoading, isError, error, refetch } = useLeadsQuery();
  const { data: stages = [] } = useStagesQuery();
  const { data: users = [] } = useUsersQuery();
  const { data: services = [] } = useTaxServicesQuery();
  const { updateLeadStage, addPipelineStage } = useLeadMutations();
  const { updateLead } = useLeadSuiteMutations();

  const [viewMode, setViewMode] = useState<"stage" | "temperature">("stage");
  const [search, setSearch] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [undoItem, setUndoItem] = useState<UndoSnapshot | null>(null);
  const [followUpTarget, setFollowUpTarget] = useState<Lead | null>(null);
  const [quickStageOpen, setQuickStageOpen] = useState(false);
  const [quickStageName, setQuickStageName] = useState("");
  const [quickStageError, setQuickStageError] = useState<string | null>(null);
  const [columnLimits, setColumnLimits] = useState<Record<string, number>>({});

  const INITIAL_COLUMN_CARDS = 6;
  const expandColumn = (key: string) =>
    setColumnLimits((prev) => ({ ...prev, [key]: (prev[key] ?? INITIAL_COLUMN_CARDS) + INITIAL_COLUMN_CARDS }));
  const collapseColumn = (key: string) =>
    setColumnLimits((prev) => ({ ...prev, [key]: INITIAL_COLUMN_CARDS }));

  const debouncedQuery = useDebounce(search, 250);

  const leadStages = useMemo(
    () => stages.filter((s) => s.scope === "LEAD").sort((a, b) => a.order - b.order),
    [stages],
  );

  const ownerOptions = useMemo(
    () => [
      { value: "all", label: "All Executives" },
      { value: "unassigned", label: "Unassigned" },
      ...users.filter((u) => u.active && u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name })),
    ],
    [users],
  );

  const serviceOptions = useMemo(
    () => [
      { value: "all", label: "All Services" },
      ...services.map((s) => ({ value: s.name, label: s.active ? s.name : `${s.name} (Paused)` })),
    ],
    [services],
  );

  const filteredLeads = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      if (lead.mergedIntoLeadId) return false;
      if (ownerFilter !== "all" && (lead.assignedToId ?? "unassigned") !== ownerFilter) return false;
      if (serviceFilter !== "all" && lead.serviceCategory !== serviceFilter) return false;
      if (dateFrom && lead.createdAt.slice(0, 10) < dateFrom.slice(0, 10)) return false;
      if (!q) return true;
      return `${lead.fullName} ${lead.businessName} ${lead.phone} ${lead.serviceCategory}`.toLowerCase().includes(q);
    });
  }, [leads, debouncedQuery, ownerFilter, serviceFilter, dateFrom]);

  const totalPipelineValue = filteredLeads.reduce((sum, l) => sum + (l.estimatedValueInr ?? 0), 0);
  const hotCount = filteredLeads.filter((l) => l.temperature === "HOT").length;
  const activeCount = filteredLeads.filter((l) => !l.convertedCustomerId).length;

  const handleStageChange = (lead: Lead, toStageId: string) => {
    if (lead.stageId === toStageId) return;
    setUndoItem({ leadId: lead.id, leadName: lead.fullName, mode: "stage", previousValue: lead.stageId });
    updateLeadStage.mutate({ leadId: lead.id, toStageId });
  };

  const handleTemperatureChange = (lead: Lead, nextTemp: LeadTemperature) => {
    if (lead.temperature === nextTemp) return;
    setUndoItem({ leadId: lead.id, leadName: lead.fullName, mode: "temp", previousValue: lead.temperature });
    updateLead.mutate({ id: lead.id, values: { temperature: nextTemp } });
  };

  const handleUndoLastMove = () => {
    if (!undoItem) return;
    if (undoItem.mode === "stage") {
      updateLeadStage.mutate({ leadId: undoItem.leadId, toStageId: undoItem.previousValue });
    } else {
      updateLead.mutate({
        id: undoItem.leadId,
        values: { temperature: undoItem.previousValue as LeadTemperature },
      });
    }
    toast.info(`Reverted last update for ${undoItem.leadName}`);
    setUndoItem(null);
  };

  if (isLoading && leads.length === 0) {
    return <ModuleSkeleton />;
  }

  if (isError && leads.length === 0) {
    return (
      <EmptyState
        title="Unable to load sales pipeline"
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

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Sales Pipeline</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Interactive Tax Beam Kanban across stages or temperature buckets with INR valuation &amp; instant
            follow-ups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentTabs
            value={viewMode}
            onChange={(val) => setViewMode(val as "stage" | "temperature")}
            options={[
              { value: "stage", label: "Stage View" },
              { value: "temperature", label: "Temperature View" },
            ]}
          />
          {undoItem && (
            <Button variant="outline" size="sm" onClick={handleUndoLastMove}>
              <Icon name="undo" size={14} />
              <span>Undo Move</span>
            </Button>
          )}
          {isAdmin && viewMode === "stage" && (
            <Button variant="outline" size="sm" onClick={() => setQuickStageOpen(true)}>
              <Icon name="plus" size={14} />
              <span>Add Stage</span>
            </Button>
          )}
          <Link href={APP_ROUTES.LEADS_CREATE}>
            <Button variant="lime" size="sm">
              <Icon name="plus" size={15} />
              <span>New Lead</span>
            </Button>
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Filtered Deals"
          value={filteredLeads.length}
          hint={`${activeCount} open in funnel`}
          icon="trending-up"
          active
          accent="lime"
        />
        <KpiCard
          label="Pipeline Valuation"
          value={formatCurrencyInr(totalPipelineValue)}
          hint="Estimated compliance fees"
          icon="file-text"
          accent="positive"
        />
        <KpiCard
          label="Hot Opportunities"
          value={hotCount}
          hint="Ready for quick conversion"
          icon="flame"
          accent={hotCount > 0 ? "danger" : "neutral"}
        />
        <KpiCard
          label="Active Stages"
          value={leadStages.length}
          hint="Drag or use quick switcher"
          icon="check-circle"
          accent="neutral"
        />
      </div>

      <section className="rounded-[24px] border border-line bg-surface p-4 shadow-[var(--shadow-card)]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Icon
              name="search"
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contact, company, phone or service..."
              className="pl-10"
            />
          </div>
          <Select options={ownerOptions} value={ownerFilter} onChange={setOwnerFilter} />
          <Select options={serviceOptions} value={serviceFilter} onChange={setServiceFilter} />
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <DateTimePicker value={dateFrom} onChange={setDateFrom} mode="date" placeholder="From date" />
            </div>
            {(search || ownerFilter !== "all" || serviceFilter !== "all" || dateFrom) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setOwnerFilter("all");
                  setServiceFilter("all");
                  setDateFrom("");
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </div>
      </section>

      <div className="flex gap-4 overflow-x-auto scrollbar-thin pb-3">
        {(viewMode === "stage"
          ? leadStages.map((st) => ({
              key: st.id,
              label: st.name,
              dotClass: st.isTerminalWon ? "bg-positive" : st.isTerminalLost ? "bg-danger" : "bg-lime",
              items: filteredLeads.filter((l) => l.stageId === st.id),
            }))
          : TEMPERATURE_COLUMNS.map((col) => ({
              key: col.key,
              label: col.label,
              dotClass: col.dotClass,
              items: filteredLeads.filter((l) => l.temperature === col.key),
            }))
        ).map((col) => {
          const colTotal = col.items.reduce((acc, item) => acc + (item.estimatedValueInr ?? 0), 0);
          const colLimit = columnLimits[col.key] ?? INITIAL_COLUMN_CARDS;
          const visibleItems = col.items.slice(0, colLimit);
          const remainingCount = Math.max(0, col.items.length - visibleItems.length);
          const isExpanded = colLimit > INITIAL_COLUMN_CARDS && col.items.length > INITIAL_COLUMN_CARDS;

          return (
            <div
              key={col.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (!draggingId) return;
                const draggedLead = leads.find((l) => l.id === draggingId);
                setDraggingId(null);
                if (!draggedLead) return;
                if (viewMode === "stage") {
                  handleStageChange(draggedLead, col.key);
                } else {
                  handleTemperatureChange(draggedLead, col.key as LeadTemperature);
                }
              }}
              className="flex min-w-[295px] flex-1 shrink-0 flex-col rounded-[24px] border border-line bg-surface-muted/55 p-3.5 transition-colors"
            >
              <div className="mb-3 flex items-center justify-between gap-2 px-1">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={cn("size-2.5 rounded-full border border-forest/30 shrink-0", col.dotClass)} />
                    <span className="truncate text-sm font-medium text-ink">{col.label}</span>
                  </div>
                  <p className="mt-0.5 pl-4 text-[11px] font-medium text-forest tabular-metrics">
                    {formatCurrencyInr(colTotal)}
                  </p>
                </div>
                <span className="rounded-full bg-surface border border-line px-2.5 py-0.5 text-xs font-medium text-ink tabular-metrics">
                  {col.items.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {col.items.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-line p-6 text-center text-xs text-muted">
                    Drop lead card here or switch filter
                  </div>
                ) : (
                  visibleItems.map((lead) => (
                    <div
                      key={lead.id}
                      draggable
                      onDragStart={() => setDraggingId(lead.id)}
                      onDragEnd={() => setDraggingId(null)}
                      className="rounded-2xl border border-line bg-surface p-3.5 shadow-[var(--shadow-card)] space-y-2.5 cursor-grab active:cursor-grabbing hover:border-lime-ring transition-all"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`${APP_ROUTES.LEADS}/${lead.id}`}
                            className="block truncate text-sm font-medium text-ink hover:text-forest hover:underline"
                          >
                            {lead.fullName}
                          </Link>
                          <p className="truncate text-xs text-muted">{lead.businessName}</p>
                        </div>
                        <ClickToCallButton
                          entityType="LEAD"
                          entityId={lead.id}
                          entityName={lead.fullName}
                          phoneNumber={lead.phone}
                          compact
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge
                          label={lead.temperature}
                          tone={
                            lead.temperature === "HOT" ? "danger" : lead.temperature === "WARM" ? "warning" : "neutral"
                          }
                          dot={false}
                        />
                        <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-forest truncate max-w-[145px]">
                          {lead.serviceCategory}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-muted">
                        <span className="truncate">{lead.assignedToName ?? "Unassigned"}</span>
                        <span className="font-medium text-ink tabular-metrics">
                          {formatCurrencyInr(lead.estimatedValueInr ?? 0)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 pt-1">
                        <div className="min-w-0 flex-1">
                          {viewMode === "stage" ? (
                            <Select
                              size="sm"
                              value={lead.stageId}
                              onChange={(toStageId) => handleStageChange(lead, toStageId)}
                              options={leadStages.map((s) => ({ value: s.id, label: s.name }))}
                            />
                          ) : (
                            <Select
                              size="sm"
                              value={lead.temperature}
                              onChange={(val) => handleTemperatureChange(lead, val as LeadTemperature)}
                              options={TEMPERATURE_COLUMNS.map((t) => ({ value: t.key, label: t.label }))}
                            />
                          )}
                        </div>
                        <Tooltip content="Schedule Follow-Up">
                          <button
                            type="button"
                            onClick={() => setFollowUpTarget(lead)}
                            aria-label={`Schedule follow-up for ${lead.fullName}`}
                            className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface-muted text-ink-soft hover:border-lime-ring hover:bg-lime-tint"
                          >
                            <Icon name="calendar-clock" size={15} />
                          </button>
                        </Tooltip>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {(remainingCount > 0 || isExpanded) && (
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/70 pt-2.5">
                  {remainingCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => expandColumn(col.key)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-forest transition-colors hover:border-lime-ring hover:bg-lime-tint"
                    >
                      <Icon name="plus" size={12} />
                      <span>View More ({remainingCount} more)</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-muted px-1">All {col.items.length} shown</span>
                  )}
                  {isExpanded && (
                    <button
                      type="button"
                      onClick={() => collapseColumn(col.key)}
                      className="rounded-full px-2.5 py-1.5 text-[11px] font-medium text-muted hover:bg-surface hover:text-ink"
                    >
                      Show Less
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {followUpTarget && (
        <ScheduleFollowUpModal
          open={Boolean(followUpTarget)}
          onClose={() => setFollowUpTarget(null)}
          entityType="LEAD"
          entityId={followUpTarget.id}
          entityName={followUpTarget.fullName}
          phoneNumber={followUpTarget.phone}
        />
      )}

      <Modal
        open={quickStageOpen}
        onClose={() => {
          setQuickStageOpen(false);
          setQuickStageError(null);
        }}
        title="Quick-Add Lead Pipeline Stage"
        subtitle="Creates a new Kanban lane reflected across Settings and Lead forms."
        size="sm"
      >
        <form
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            const cleanName = quickStageName.trim();
            if (cleanName.length < 2) {
              setQuickStageError("Stage name must be at least 2 characters.");
              return;
            }
            setQuickStageError(null);
            try {
              await addPipelineStage.mutateAsync({
                name: cleanName,
                scope: "LEAD",
                colorTone: "lime",
                notifyOnEntry: false,
              });
              setQuickStageName("");
              setQuickStageOpen(false);
            } catch (err) {
              setQuickStageError(err instanceof Error ? err.message : "Could not create pipeline stage.");
            }
          }}
          className="space-y-4"
        >
          <FormField label="Stage Name" required error={quickStageError ?? undefined}>
            <Input
              value={quickStageName}
              hasError={Boolean(quickStageError)}
              maxLength={40}
              onChange={(e) => setQuickStageName(e.target.value)}
              placeholder="e.g. Fee Negotiation"
            />
          </FormField>
          <div className="flex justify-end gap-2 border-t border-line pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setQuickStageOpen(false);
                setQuickStageError(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="lime" disabled={addPipelineStage.isPending}>
              {addPipelineStage.isPending ? "Adding..." : "Add Kanban Stage"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
