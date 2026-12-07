"use client";

import { useMemo, useState } from "react";
import { useCustomersQuery, useDebounce, useStagesQuery } from "@/hooks";
import type { Customer } from "@/types";
import { ClickToCallButton } from "@/components/shared";
import { DataTable, FilterBar, KpiCard, StatusBadge, type DataColumn } from "@/components/ui";

export function CustomersContent() {
  const { data: customers = [] } = useCustomersQuery();
  const { data: stages = [] } = useStagesQuery();
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 300);

  const stageNames = Object.fromEntries(stages.map((s) => [s.id, s.name]));

  const filtered = useMemo(() => {
    const q = debounced.toLowerCase().trim();
    if (!q) return customers;
    return customers.filter((c) =>
      `${c.fullName} ${c.businessName} ${c.email} ${c.phone} ${c.serviceCategory}`.toLowerCase().includes(q),
    );
  }, [customers, debounced]);

  const columns: DataColumn<Customer>[] = [
    {
      key: "name",
      header: "Customer & Business",
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.fullName}</p>
          <p className="text-xs text-muted">{row.businessName}</p>
        </div>
      ),
    },
    {
      key: "service",
      header: "Service",
      render: (row) => <span className="text-xs text-ink-soft">{row.serviceCategory}</span>,
    },
    {
      key: "stage",
      header: "Portal Status",
      render: (row) => <StatusBadge label={stageNames[row.customerStageId] ?? "Active"} tone="forest" />,
    },
    {
      key: "portal",
      header: "Portal Access",
      render: (row) => (
        <StatusBadge
          label={row.portalEnabled ? "Active" : "Paused"}
          tone={row.portalEnabled ? "positive" : "neutral"}
        />
      ),
    },
    {
      key: "action",
      header: "Action",
      align: "right",
      render: (row) => (
        <ClickToCallButton
          entityType="CUSTOMER"
          entityId={row.id}
          entityName={row.fullName}
          phoneNumber={row.phone}
          compact
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Customers</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted">
          Converted Tax Beam clients with customer-facing portal progress &amp; communication history.
        </p>
      </header>

      <FilterBar searchValue={search} onSearchChange={setSearch} onReset={() => setSearch("")} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard label="Total Customers" value={customers.length} accent="lime" />
        <KpiCard label="Portal Enabled" value={customers.filter((c) => c.portalEnabled).length} accent="positive" />
        <KpiCard label="Assigned Accounts" value={customers.filter((c) => c.assignedToId).length} />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowKey={(row) => row.id}
        emptyIcon={customers.length > 0 ? "search-x" : "briefcase"}
        renderMobileCard={(row) => (
          <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-ink">{row.fullName}</p>
                <p className="text-xs text-muted">{row.businessName}</p>
              </div>
              <StatusBadge label={stageNames[row.customerStageId] ?? "Active"} tone="forest" />
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-line/60">
              <span className="text-xs text-muted tabular-metrics">{row.phone}</span>
              <ClickToCallButton
                entityType="CUSTOMER"
                entityId={row.id}
                entityName={row.fullName}
                phoneNumber={row.phone}
              />
            </div>
          </div>
        )}
      />
    </div>
  );
}
