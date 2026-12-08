"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { APP_ROUTES, ROLE_DEFAULT_PERMISSIONS, ROLE_LABELS } from "@/constants";
import { useDebounce, useOperationsSuiteMutations, useUsersQuery } from "@/hooks";
import { cn, formatIstDateTime } from "@/lib";
import { revokeUserSchema, userFormSchema, type RevokeUserValues, type UserFormValues } from "@/lib/validations";
import type { ManagedUser, ModuleKey, UserRole } from "@/types";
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
  Select,
  StatusBadge,
  Switch,
  Textarea,
  Tooltip,
  type DataColumn,
} from "@/components/ui";

const PERMISSION_MODULES: Array<{ key: ModuleKey; label: string }> = [
  { key: "dashboard", label: "Dashboard" },
  { key: "leads", label: "Leads Management" },
  { key: "pipeline", label: "Sales Pipeline" },
  { key: "calls", label: "Calls & Dialer" },
  { key: "customers", label: "Customers & Portal" },
  { key: "tasks", label: "Tasks Queue" },
  { key: "follow-ups", label: "Follow-Ups" },
  { key: "calendar", label: "Calendar" },
  { key: "reports", label: "Reports Hub" },
  { key: "users", label: "User & Role Matrix" },
  { key: "notifications", label: "Notifications" },
  { key: "settings", label: "Workspace Settings" },
];

export function UsersContent() {
  const { data: users = [] } = useUsersQuery();
  const { createUser, updateUserPermissions, revokeUser } = useOperationsSuiteMutations();

  const [roleTab, setRoleTab] = useState("all");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [permTarget, setPermTarget] = useState<ManagedUser | null>(null);
  const [draftRole, setDraftRole] = useState<UserRole>("SALES_EXECUTIVE");
  const [draftPerms, setDraftPerms] = useState<ModuleKey[]>([]);
  const [revokeTarget, setRevokeTarget] = useState<ManagedUser | null>(null);

  const debounced = useDebounce(search, 250);

  const activeUsers = useMemo(() => users.filter((u) => u.active), [users]);
  const revokedCount = useMemo(() => users.filter((u) => !u.active).length, [users]);

  const filteredUsers = useMemo(() => {
    const q = debounced.toLowerCase().trim();
    return activeUsers.filter((u) => {
      if (roleTab !== "all" && u.role !== roleTab) return false;
      if (!q) return true;
      return `${u.name} ${u.email} ${u.phone} ${ROLE_LABELS[u.role]}`.toLowerCase().includes(q);
    });
  }, [activeUsers, roleTab, debounced]);

  const createForm = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: { name: "", email: "", phone: "", role: "SALES_EXECUTIVE" },
  });

  const revokeForm = useForm<RevokeUserValues>({
    resolver: zodResolver(revokeUserSchema),
    defaultValues: { reason: "" },
  });

  const handleOpenPermissions = (user: ManagedUser) => {
    setPermTarget(user);
    setDraftRole(user.role);
    setDraftPerms(user.permissions);
  };

  const handleToggleModule = (mod: ModuleKey) => {
    setDraftPerms((prev) => (prev.includes(mod) ? prev.filter((item) => item !== mod) : [...prev, mod]));
  };

  const handleSavePermissions = async () => {
    if (!permTarget) return;
    await updateUserPermissions.mutateAsync({
      userId: permTarget.id,
      role: draftRole,
      permissions: draftPerms,
    });
    setPermTarget(null);
  };

  const columns: DataColumn<ManagedUser>[] = [
    {
      key: "member",
      header: "Team Member",
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-ink truncate">{row.name}</p>
          <p className="text-xs text-muted truncate">{row.email}</p>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone",
      render: (row) => <span className="text-xs font-mono text-ink-soft tabular-metrics">{row.phone}</span>,
    },
    {
      key: "role",
      header: "Assigned Role",
      render: (row) => (
        <StatusBadge
          label={ROLE_LABELS[row.role]}
          tone={row.role === "SUPER_ADMIN" ? "lime" : row.role === "SALES_EXECUTIVE" ? "forest" : "neutral"}
        />
      ),
    },
    {
      key: "perms",
      header: "Module Access",
      render: (row) => (
        <span className="text-xs text-muted tabular-metrics">{row.permissions.length} modules enabled</span>
      ),
    },
    {
      key: "created",
      header: "Provisioned",
      render: (row) => <span className="text-xs text-muted tabular-metrics">{formatIstDateTime(row.createdAt)}</span>,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button variant="outline" size="sm" onClick={() => handleOpenPermissions(row)}>
            <Icon name="sliders-horizontal" size={14} />
            <span>Permissions</span>
          </Button>
          {row.role !== "SUPER_ADMIN" && (
            <Tooltip content="Suspend account">
              <Button variant="danger" size="sm" onClick={() => setRevokeTarget(row)}>
                <Icon name="ban" size={14} />
              </Button>
            </Tooltip>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Users &amp; Role Permissions</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Provision Tax Beam staff, configure per-module RBAC access &amp; manage suspended accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href={APP_ROUTES.USERS_REVOKED}>
            <Button variant="outline" size="sm">
              <Icon name="ban" size={14} />
              <span>Revoked ({revokedCount})</span>
            </Button>
          </Link>
          <Button variant="lime" size="sm" onClick={() => setCreateOpen(true)}>
            <Icon name="user-plus" size={15} />
            <span>Add User</span>
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Active Accounts" value={activeUsers.length} icon="users" active accent="lime" />
        <KpiCard
          label="Sales Executives"
          value={activeUsers.filter((u) => u.role === "SALES_EXECUTIVE").length}
          icon="user-check"
          accent="positive"
        />
        <KpiCard
          label="Customer Logins"
          value={activeUsers.filter((u) => u.role === "CUSTOMER").length}
          icon="briefcase"
          accent="neutral"
        />
        <KpiCard
          label="Suspended / Revoked"
          value={revokedCount}
          icon="ban"
          accent={revokedCount > 0 ? "danger" : "neutral"}
        />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        onReset={() => {
          setSearch("");
          setRoleTab("all");
        }}
        quickTabs={
          <SegmentTabs
            value={roleTab}
            onChange={setRoleTab}
            options={[
              { value: "all", label: `All Active (${activeUsers.length})` },
              { value: "SUPER_ADMIN", label: "Super Admin" },
              { value: "SALES_EXECUTIVE", label: "Sales Executives" },
              { value: "CUSTOMER", label: "Portal Clients" },
            ]}
          />
        }
      />

      <DataTable
        data={filteredUsers}
        columns={columns}
        getRowKey={(row) => row.id}
        emptyIcon="users"
        renderMobileCard={(row) => (
          <div className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">{row.name}</p>
                <p className="text-xs text-muted truncate">{row.email}</p>
              </div>
              <StatusBadge label={ROLE_LABELS[row.role]} tone="lime" dot={false} />
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/60">
              <span className="text-xs text-muted">{row.permissions.length} modules</span>
              <div className="flex items-center gap-1.5">
                <Button variant="outline" size="sm" onClick={() => handleOpenPermissions(row)}>
                  Permissions
                </Button>
                {row.role !== "SUPER_ADMIN" && (
                  <Button variant="danger" size="sm" onClick={() => setRevokeTarget(row)}>
                    <Icon name="ban" size={14} />
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Provision New Team or Portal User"
        subtitle="Creates active credentials with role-default RBAC permissions."
      >
        <form
          onSubmit={createForm.handleSubmit(async (values) => {
            await createUser.mutateAsync(values);
            createForm.reset();
            setCreateOpen(false);
          })}
          className="space-y-4"
        >
          <FormField label="Full Name" required error={createForm.formState.errors.name?.message}>
            <Input {...createForm.register("name")} placeholder="e.g. Ananya Deshmukh" />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Work Email" required error={createForm.formState.errors.email?.message}>
              <Input {...createForm.register("email")} type="email" placeholder="ananya@taxbeam.in" />
            </FormField>
            <FormField label="Mobile Number" required error={createForm.formState.errors.phone?.message}>
              <Input {...createForm.register("phone")} placeholder="+91 98200 44110" className="font-mono" />
            </FormField>
          </div>
          <FormField label="Role Preset" required>
            <Controller
              name="role"
              control={createForm.control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: "SALES_EXECUTIVE", label: ROLE_LABELS.SALES_EXECUTIVE },
                    { value: "SUPER_ADMIN", label: ROLE_LABELS.SUPER_ADMIN },
                    { value: "CUSTOMER", label: ROLE_LABELS.CUSTOMER },
                  ]}
                />
              )}
            />
          </FormField>
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="lime" disabled={createUser.isPending}>
              {createUser.isPending ? "Creating..." : "Create Account"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(permTarget)}
        onClose={() => setPermTarget(null)}
        title={permTarget ? `Permissions Matrix • ${permTarget.name}` : "Permissions Matrix"}
        subtitle="Customize role and module-level workspace visibility."
      >
        <div className="space-y-4">
          <FormField label="Primary Role">
            <Select
              value={draftRole}
              onChange={(nextRole) => {
                const castRole = nextRole as UserRole;
                setDraftRole(castRole);
                setDraftPerms([...ROLE_DEFAULT_PERMISSIONS[castRole]]);
              }}
              options={[
                { value: "SUPER_ADMIN", label: ROLE_LABELS.SUPER_ADMIN },
                { value: "SALES_EXECUTIVE", label: ROLE_LABELS.SALES_EXECUTIVE },
                { value: "CUSTOMER", label: ROLE_LABELS.CUSTOMER },
              ]}
            />
          </FormField>

          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">Allowed CRM Modules</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-64 overflow-y-auto scrollbar-thin pr-1">
              {PERMISSION_MODULES.map((mod) => {
                const enabled = draftPerms.includes(mod.key);
                return (
                  <div
                    key={mod.key}
                    className={cn(
                      "flex items-center justify-between rounded-xl border px-3 py-2",
                      enabled ? "border-lime-ring bg-lime-tint/40" : "border-line bg-surface-muted/40",
                    )}
                  >
                    <span className="text-xs font-medium text-ink">{mod.label}</span>
                    <Switch checked={enabled} onChange={() => handleToggleModule(mod.key)} />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button variant="ghost" onClick={() => setPermTarget(null)}>
              Cancel
            </Button>
            <Button variant="lime" onClick={handleSavePermissions} disabled={updateUserPermissions.isPending}>
              {updateUserPermissions.isPending ? "Saving..." : "Save Permissions"}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        title={revokeTarget ? `Suspend Account • ${revokeTarget.name}` : "Suspend Account"}
        subtitle="Moves this user to the Revoked Accounts log and pauses active access."
      >
        <form
          onSubmit={revokeForm.handleSubmit(async (values) => {
            if (!revokeTarget) return;
            await revokeUser.mutateAsync({ userId: revokeTarget.id, reason: values.reason });
            revokeForm.reset();
            setRevokeTarget(null);
          })}
          className="space-y-4"
        >
          <FormField label="Audit Reason for Suspension" required error={revokeForm.formState.errors.reason?.message}>
            <Textarea
              rows={3}
              {...revokeForm.register("reason")}
              placeholder="e.g. Executive offboarding or temporary compliance pause..."
            />
          </FormField>
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button variant="ghost" onClick={() => setRevokeTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={revokeUser.isPending}>
              {revokeUser.isPending ? "Suspending..." : "Confirm Suspend"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
