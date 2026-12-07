"use client";

import { useState } from "react";
import { DEFAULT_BRAND_SETTINGS, ROLE_LABELS } from "@/constants";
import { useCallingConnectionsQuery, useLeadMutations, useStagesQuery, useUsersQuery } from "@/hooks";
import { Button, Input, SegmentTabs, Select, StatusBadge } from "@/components/ui";

export function SettingsContent() {
  const [tab, setTab] = useState("calling");
  const [newStageName, setNewStageName] = useState("");
  const [stageScope, setStageScope] = useState<"LEAD" | "CUSTOMER">("LEAD");

  const { data: users = [] } = useUsersQuery();
  const { data: stages = [] } = useStagesQuery();
  const { data: connections = [] } = useCallingConnectionsQuery();
  const { toggleCallingConnection, addPipelineStage } = useLeadMutations();

  const handleAddStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newStageName.trim().length < 2) return;
    await addPipelineStage.mutateAsync({
      name: newStageName.trim(),
      scope: stageScope,
      colorTone: "lime",
      notifyOnEntry: true,
    });
    setNewStageName("");
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Settings &amp; Configuration</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted">
          Manage users &amp; roles, configurable pipeline stages, Zoom Phone &amp; RingCentral connections, and PWA
          branding.
        </p>
      </header>

      <SegmentTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "calling", label: "Zoom Phone & RingCentral" },
          { value: "pipeline", label: "Pipeline Stages Builder" },
          { value: "users", label: "Users & Roles" },
          { value: "branding", label: "Branding & PWA" },
        ]}
      />

      {tab === "calling" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {connections.map((conn) => (
            <div
              key={conn.id}
              className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-medium text-ink">{conn.label}</h2>
                  <p className="text-xs text-muted">
                    {conn.connected ? `${conn.accountEmail} • ${conn.extensionNumber}` : "Not authorized yet"}
                  </p>
                </div>
                <StatusBadge
                  label={conn.connected ? "Connected" : "Disconnected"}
                  tone={conn.connected ? "positive" : "neutral"}
                />
              </div>
              <Button
                variant={conn.connected ? "outline" : "lime"}
                onClick={() => toggleCallingConnection.mutate(conn.provider)}
                className="w-full sm:w-auto"
              >
                {conn.connected ? "Disconnect Account" : `Connect ${conn.label}`}
              </Button>
            </div>
          ))}
        </div>
      )}

      {tab === "pipeline" && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddStage}
            className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-3"
          >
            <h2 className="text-sm font-medium text-ink">Add Custom Pipeline Stage</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input
                placeholder="e.g. ITR Docs Verification"
                value={newStageName}
                onChange={(e) => setNewStageName(e.target.value)}
              />
              <Select
                value={stageScope}
                onChange={(v) => setStageScope(v as "LEAD" | "CUSTOMER")}
                options={[
                  { value: "LEAD", label: "Lead Sales Stage" },
                  { value: "CUSTOMER", label: "Customer Portal Milestone" },
                ]}
              />
              <Button type="submit" variant="lime" className="w-full">
                Add Stage
              </Button>
            </div>
          </form>

          <div className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-2.5">
            <h3 className="text-sm font-medium text-ink">Configured Stages</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {stages.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-[16px] border border-line bg-canvas/70 px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-xs font-medium text-ink">{s.name}</p>
                    <p className="text-[11px] text-muted">{s.scope}</p>
                  </div>
                  <StatusBadge label={`#${s.order}`} tone={s.colorTone} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "users" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {users.map((u) => (
            <div
              key={u.id}
              className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">{u.name}</p>
                <p className="text-xs text-muted truncate">{u.email}</p>
              </div>
              <StatusBadge label={ROLE_LABELS[u.role]} tone={u.role === "SUPER_ADMIN" ? "lime" : "forest"} />
            </div>
          ))}
        </div>
      )}

      {tab === "branding" && (
        <div className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase text-muted">Organization Name</p>
            <p className="mt-1 text-base font-medium text-ink">{DEFAULT_BRAND_SETTINGS.companyName}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-muted">Custom Domain Target</p>
            <p className="mt-1 text-base font-medium text-ink">{DEFAULT_BRAND_SETTINGS.customDomain}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-muted">Installable Web App (PWA)</p>
            <div className="mt-1">
              <StatusBadge label="PWA Ready & Manifest Active" tone="positive" />
            </div>
          </div>
          <div>
            <p className="text-xs uppercase text-muted">Active Theme System</p>
            <div className="mt-1">
              <StatusBadge label="Light Mode Green (#D2EE39 + #1B3B2B)" tone="lime" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
