"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { APP_ROUTES, ROLE_LABELS } from "@/constants";
import { useDebounce, useOperationsSuiteMutations, useUsersQuery } from "@/hooks";
import { formatIstDateTime } from "@/lib";
import type { ManagedUser } from "@/types";
import {
  Button,
  DataTable,
  FilterBar,
  Icon,
  KpiCard,
  Modal,
  StatusBadge,
  type DataColumn,
} from "@/components/ui";

export function RevokedUsersContent() {
  const { data: users = [] } = useUsersQuery();
  const { reactivateUser } = useOperationsSuiteMutations();

  const [search, setSearch] = useState("");
  const [inspecting, setInspecting] = useState<ManagedUser | null>(null);
  const debounced = useDebounce(search, 250);

  const revokedUsers = useMemo(() => {
    const q = debounced.toLowerCase().trim();
    return users
      .filter((u) => !u.active)
      .filter((u) => {
        if (!q) return true;
        return `${u.name} ${u.email} ${u.revokedReason ?? ""} ${ROLE_LABELS[u.role]}`
          .toLowerCase()
          .includes(q);
      });
  }, [users, debounced]);

  const columns: DataColumn<ManagedUser>[] = [
    {
      key: "name",
      header: "Suspended Account",
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-ink truncate">{row.name}</p>
          <p className="text-xs text-muted truncate">{row.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Previous Role",
      render: (row) => <StatusBadge label={ROLE_LABELS[row.role]} tone="neutral" />,
    },
    {
      key: "reason",
      header: "Audit Reason",
      render: (row) => <p className="text-xs text-ink-soft line-clamp-1 max-w-xs">{row.revokedReason ?? "Administrative hold"}</p>,
    },
    {
      key: "revokedAt",
      header: "Revoked At & By",
      render: (row) => (
        <div>
          <p className="text-xs text-ink-soft tabular-metrics">{formatIstDateTime(row.revokedAt)}</p>
          <p className="text-[11px] text-muted">{row.revokedByName ?? "Super Admin"}</p>
        </div>
      ),
    },
    {
      key: "actions",
      header: "Recovery",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button variant="outline" size="sm" onClick={() => setInspecting(row)}>
            Audit Details
          </Button>
          <Button
            variant="lime"
            size="sm"
            onClick={() => reactivateUser.mutate(row.id)}
            disabled={reactivateUser.isPending}
          >
            <Icon name="rotate-ccw" size={14} />
            <span>Reactivate</span>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted mb-1">
            <Link href={APP_ROUTES.USERS} className="hover:text-forest hover:underline">
              Users &amp; Roles
            </Link>
            <span>/</span>
            <span className="text-ink font-medium">Revoked Accounts</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Revoked &amp; Suspended Users</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Audit deactivated executive &amp; portal accounts with 1-click access restoration.
          </p>
        </div>

        <Link href={APP_ROUTES.USERS}>
          <Button variant="outline" size="sm">
            <Icon name="users" size={14} />
            <span>Back to Active Users</span>
          </Button>
        </Link>
      </header>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <KpiCard
          label="Suspended Accounts"
          value={revokedUsers.length}
          icon="ban"
          active
          accent={revokedUsers.length > 0 ? "danger" : "positive"}
        />
        <KpiCard
          label="Active Workforce"
          value={users.filter((u) => u.active).length}
          icon="user-check"
          accent="positive"
        />
        <KpiCard label="Total Provisions" value={users.length} icon="users" accent="neutral" />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        onReset={() => setSearch("")}
      />

      <DataTable
        data={revokedUsers}
        columns={columns}
        getRowKey={(row) => row.id}
        emptyIcon="check"
        renderMobileCard={(row) => (
          <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">{row.name}</p>
                <p className="text-xs text-muted truncate">{row.revokedReason ?? "Administrative hold"}</p>
              </div>
              <StatusBadge label={ROLE_LABELS[row.role]} tone="neutral" dot={false} />
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/60">
              <span className="text-[11px] text-muted tabular-metrics">{formatIstDateTime(row.revokedAt)}</span>
              <Button variant="lime" size="sm" onClick={() => reactivateUser.mutate(row.id)}>
                Reactivate
              </Button>
            </div>
          </div>
        )}
      />

      <Modal
        open={Boolean(inspecting)}
        onClose={() => setInspecting(null)}
        title={inspecting ? `Revocation Record • ${inspecting.name}` : "Revocation Record"}
        subtitle={inspecting ? inspecting.email : ""}
      >
        {inspecting && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs uppercase text-muted">Role</p>
                <p className="font-medium text-ink">{ROLE_LABELS[inspecting.role]}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-muted">Phone</p>
                <p className="font-mono text-xs text-ink">{inspecting.phone}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-muted">Suspended At</p>
                <p className="text-xs text-ink tabular-metrics">{formatIstDateTime(inspecting.revokedAt)}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-muted">Suspended By</p>
                <p className="font-medium text-ink">{inspecting.revokedByName ?? "Super Admin"}</p>
              </div>
            </div>
            <div className="rounded-2xl border border-danger/20 bg-danger-soft/45 p-3.5">
              <p className="text-xs uppercase text-danger font-medium">Audit Reason</p>
              <p className="mt-1 text-sm text-ink">{inspecting.revokedReason ?? "Administrative hold"}</p>
            </div>
            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button variant="ghost" onClick={() => setInspecting(null)}>
                Close
              </Button>
              <Button
                variant="lime"
                onClick={async () => {
                  await reactivateUser.mutateAsync(inspecting.id);
                  setInspecting(null);
                }}
              >
                Reactivate Account Now
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
