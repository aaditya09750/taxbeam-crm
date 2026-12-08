"use client";

import { useMemo, useState } from "react";
import {
  useCustomersQuery,
  useDebounce,
  useOperationsSuiteMutations,
  useStagesQuery,
} from "@/hooks";
import type { Customer } from "@/types";
import { ClickToCallButton } from "@/components/shared";
import { CustomerDetailDrawer } from "@/components/modules/customers";
import {
  Button,
  DataTable,
  EmptyState,
  FilterBar,
  KpiCard,
  ModuleSkeleton,
  SegmentTabs,
  StatusBadge,
  Switch,
  type DataColumn,
} from "@/components/ui";

export function CustomersContent() {
  const { data: customers = [], isLoading, isError, error, refetch } = useCustomersQuery();
  const { data: stages = [] } = useStagesQuery();
  const { toggleCustomerPortal } = useOperationsSuiteMutations();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const debounced = useDebounce(search, 250);
  const stageNames = useMemo(
    () => Object.fromEntries(stages.map((s) => [s.id, s.name])),
    [stages],
  );

  const completedStageId = useMemo(
    () => stages.find((s) => s.scope === "CUSTOMER" && (s.isTerminalWon || s.slug === "completed"))?.id ?? "",
    [stages],
  );

  const filtered = useMemo(() => {
    const q = debounced.toLowerCase().trim();
    return customers.filter((c) => {
      if (statusFilter === "active" && !c.portalEnabled) return false;
      if (statusFilter === "paused" && c.portalEnabled) return false;
      if (statusFilter === "completed" && completedStageId && c.customerStageId !== completedStageId) return false;
      if (!q) return true;
      return `${c.fullName} ${c.businessName} ${c.customerCode} ${c.email} ${c.phone} ${c.serviceCategory}`
        .toLowerCase()
        .includes(q);
    });
  }, [customers, debounced, statusFilter, completedStageId]);

  const activeCustomer = useMemo(
    () => (selectedCustomer ? customers.find((c) => c.id === selectedCustomer.id) ?? selectedCustomer : null),
    [customers, selectedCustomer],
  );

  const columns: DataColumn<Customer>[] = [
    {
      key: "name",
      header: "Customer & Business",
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-ink truncate">{row.fullName}</p>
          <p className="text-xs text-muted truncate">
            {row.customerCode} • {row.businessName}
          </p>
        </div>
      ),
    },
    {
      key: "service",
      header: "Tax Engagement",
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-ink-soft">{row.serviceCategory}</p>
          <p className="text-[11px] font-mono text-muted">{row.gstOrPanRef ?? "No GST/PAN ref"}</p>
        </div>
      ),
    },
    {
      key: "stage",
      header: "Portal Stage",
      render: (row) => <StatusBadge label={stageNames[row.customerStageId] ?? "Onboarding"} tone="forest" />,
    },
    {
      key: "portal",
      header: "Portal Access",
      render: (row) => (
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <Switch
            checked={row.portalEnabled}
            onChange={() => toggleCustomerPortal.mutate(row.id)}
          />
          <StatusBadge
            label={row.portalEnabled ? "Active" : "Paused"}
            tone={row.portalEnabled ? "positive" : "neutral"}
          />
        </div>
      ),
    },
    {
      key: "action",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Button variant="outline" size="sm" onClick={() => setSelectedCustomer(row)}>
            Publish Update
          </Button>
          <ClickToCallButton
            entityType="CUSTOMER"
            entityId={row.id}
            entityName={row.fullName}
            phoneNumber={row.phone}
            compact
          />
        </div>
      ),
    },
  ];

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
  };

  if (isLoading && customers.length === 0) {
    return <ModuleSkeleton />;
  }

  if (isError && customers.length === 0) {
    return (
      <EmptyState
        title="Unable to load customers"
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
      <header>
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Customers &amp; Portal Control</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted">
          Converted Tax Beam clients — click any row to advance compliance milestones &amp; publish live Portal updates.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <KpiCard label="Total Customers" value={customers.length} icon="briefcase" active accent="lime" />
        <KpiCard
          label="Active Portals"
          value={customers.filter((c) => c.portalEnabled).length}
          hint="Real-time client visibility enabled"
          icon="check"
          accent="positive"
        />
        <KpiCard
          label="Completed Filings"
          value={completedStageId ? customers.filter((c) => c.customerStageId === completedStageId).length : 0}
          icon="user-check"
          accent="neutral"
        />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        onReset={resetFilters}
        quickTabs={
          <SegmentTabs
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "all", label: "All Customers" },
              { value: "active", label: "Portal Active" },
              { value: "paused", label: "Portal Paused" },
              { value: "completed", label: "Completed" },
            ]}
          />
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        getRowKey={(row) => row.id}
        onRowClick={setSelectedCustomer}
        emptyIcon={customers.length > 0 ? "search-x" : "briefcase"}
        emptyTitle={customers.length > 0 ? "No customers match current filters" : "No converted customers yet"}
        emptyDescription={
          customers.length > 0
            ? `${customers.length} customer(s) exist, but none match your search/status filter.`
            : "Convert a qualified lead to create your first active Customer Portal client."
        }
        emptyAction={
          customers.length > 0 ? (
            <Button variant="outline" size="sm" onClick={resetFilters}>
              Clear Active Filters
            </Button>
          ) : undefined
        }
        renderMobileCard={(row) => (
          <div
            onClick={() => setSelectedCustomer(row)}
            className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">{row.fullName}</p>
                <p className="text-xs text-muted truncate">{row.businessName}</p>
              </div>
              <StatusBadge label={stageNames[row.customerStageId] ?? "Onboarding"} tone="forest" />
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/60" onClick={(e) => e.stopPropagation()}>
              <Switch checked={row.portalEnabled} onChange={() => toggleCustomerPortal.mutate(row.id)} />
              <div className="flex items-center gap-1.5">
                <Button variant="outline" size="sm" onClick={() => setSelectedCustomer(row)}>
                  Update Stage
                </Button>
                <ClickToCallButton
                  entityType="CUSTOMER"
                  entityId={row.id}
                  entityName={row.fullName}
                  phoneNumber={row.phone}
                  compact
                />
              </div>
            </div>
          </div>
        )}
      />

      <CustomerDetailDrawer
        customer={activeCustomer}
        onClose={() => setSelectedCustomer(null)}
      />
    </div>
  );
}
