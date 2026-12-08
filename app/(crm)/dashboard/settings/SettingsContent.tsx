"use client";

import { useState } from "react";
import Link from "next/link";
import { APP_ROUTES, CALLING_PROVIDER_LABELS } from "@/constants";
import { useCallingConnectionsQuery, useLeadMutations, useLeadSourcesQuery, useLeadSubSourcesQuery } from "@/hooks";
import { BrandingSettingsPanel, CategoriesServicesPanel, PipelineStagesPanel } from "@/components/modules/settings";
import { Button, Icon, SegmentTabs, StatusBadge, Switch } from "@/components/ui";

export function SettingsContent() {
  const { data: connections = [] } = useCallingConnectionsQuery();
  const { data: sources = [] } = useLeadSourcesQuery();
  const { data: subSources = [] } = useLeadSubSourcesQuery();
  const { toggleCallingConnection } = useLeadMutations();

  const [tab, setTab] = useState("calling");

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Settings &amp; Setup</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted">
          Dynamic Categories &amp; Services, Pipeline Stage Builder, Sources, Cloud Calling &amp; White-Label Branding.
        </p>
      </header>

      <SegmentTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "calling", label: "Calling Integrations" },
          { value: "catalog", label: "Categories & Services" },
          { value: "pipeline", label: "Stage Builder" },
          { value: "sources", label: "Sources & Sub-Sources" },
          { value: "branding", label: "Branding & PWA" },
        ]}
      />

      {tab === "calling" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {connections.map((conn) => (
            <div
              key={conn.provider}
              className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-medium text-ink">{CALLING_PROVIDER_LABELS[conn.provider]}</h2>
                  <p className="text-xs text-muted">{conn.label}</p>
                </div>
                <StatusBadge
                  label={conn.connected ? "Connected" : "Disconnected"}
                  tone={conn.connected ? "positive" : "neutral"}
                />
              </div>
              <div className="rounded-2xl bg-canvas p-3 text-xs text-ink-soft space-y-1">
                <p>Account Email: {conn.accountEmail ?? "Pending Workspace OAuth"}</p>
                <p className="tabular-metrics">
                  Extension / Line: {conn.extensionNumber ?? "Shared Pool"} • {conn.syncedCallsCount} synced calls
                </p>
              </div>
              <Switch
                checked={conn.connected}
                onChange={() => toggleCallingConnection.mutate(conn.provider)}
                label={`Enable ${CALLING_PROVIDER_LABELS[conn.provider]} Click-to-Call`}
              />
            </div>
          ))}
        </div>
      )}

      {tab === "catalog" && <CategoriesServicesPanel />}

      {tab === "pipeline" && <PipelineStagesPanel />}

      {tab === "sources" && (
        <div className="rounded-[24px] border border-line bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-medium text-ink">Lead Sources &amp; Sub-Sources Configuration</h2>
              <p className="text-xs text-muted">
                {sources.filter((s) => s.active).length} active source channel(s) and {subSources.length} sub-source
                tag(s) configured.
              </p>
            </div>
            <Link href={APP_ROUTES.LEADS_SOURCES}>
              <Button variant="lime" size="sm">
                <Icon name="tag" size={14} />
                <span>Open Full Sources &amp; Sub-Sources Manager</span>
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sources.map((src) => {
              const subs = subSources.filter((s) => s.sourceCode === src.code);
              return (
                <div key={src.id} className="rounded-2xl border border-line bg-canvas/60 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="size-3 rounded-full shrink-0" style={{ backgroundColor: src.colorHex }} />
                      <p className="text-sm font-medium text-ink truncate">{src.name}</p>
                    </div>
                    <StatusBadge
                      label={src.active ? "Active" : "Paused"}
                      tone={src.active ? "positive" : "neutral"}
                      dot={false}
                    />
                  </div>
                  <p className="text-[11px] font-mono text-muted">
                    {src.code} • {subs.length} sub-source(s)
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "branding" && <BrandingSettingsPanel />}
    </div>
  );
}
