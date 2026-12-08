"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { CALLING_PROVIDER_LABELS, DEFAULT_BRAND_SETTINGS } from "@/constants";
import {
  useBrandingQuery,
  useCallingConnectionsQuery,
  useLeadMutations,
  useOperationsSuiteMutations,
  useStagesQuery,
} from "@/hooks";
import { brandSettingsSchema, type BrandSettingsValues } from "@/lib/validations";
import type { PipelineStage } from "@/types";
import {
  Button,
  FormField,
  Icon,
  Input,
  Modal,
  SegmentTabs,
  Select,
  StatusBadge,
  Switch,
} from "@/components/ui";

export function SettingsContent() {
  const { data: connections = [] } = useCallingConnectionsQuery();
  const { data: stages = [] } = useStagesQuery();
  const { data: branding } = useBrandingQuery();
  const { toggleCallingConnection, addPipelineStage } = useLeadMutations();
  const { updateStage, reorderStage, deleteStage, saveBranding } = useOperationsSuiteMutations();

  const [tab, setTab] = useState("calling");
  const [newStageName, setNewStageName] = useState("");
  const [stageScope, setStageScope] = useState<"LEAD" | "CUSTOMER">("LEAD");
  const [editingStage, setEditingStage] = useState<PipelineStage | null>(null);
  const [renameText, setRenameText] = useState("");
  const [notifyOnEntry, setNotifyOnEntry] = useState(false);

  const brandForm = useForm<BrandSettingsValues>({
    resolver: zodResolver(brandSettingsSchema),
    defaultValues: {
      companyName: DEFAULT_BRAND_SETTINGS.companyName,
      portalSubtitle: DEFAULT_BRAND_SETTINGS.portalSubtitle,
      customDomain: DEFAULT_BRAND_SETTINGS.customDomain,
      pwaEnabled: DEFAULT_BRAND_SETTINGS.pwaEnabled,
    },
  });

  useEffect(() => {
    if (!branding) return;
    brandForm.reset({
      companyName: branding.companyName,
      portalSubtitle: branding.portalSubtitle,
      customDomain: branding.customDomain,
      pwaEnabled: branding.pwaEnabled,
    });
  }, [branding, brandForm]);

  const sortedLeadStages = stages.filter((s) => s.scope === "LEAD").sort((a, b) => a.order - b.order);
  const sortedCustStages = stages.filter((s) => s.scope === "CUSTOMER").sort((a, b) => a.order - b.order);

  const handleAddStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStageName.trim()) return;
    await addPipelineStage.mutateAsync({
      name: newStageName.trim(),
      scope: stageScope,
      colorTone: "lime",
      notifyOnEntry: false,
    });
    setNewStageName("");
  };

  const openEditStage = (stage: PipelineStage) => {
    setEditingStage(stage);
    setRenameText(stage.name);
    setNotifyOnEntry(Boolean(stage.notifyOnEntry));
  };

  const handleSaveStageEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStage || !renameText.trim()) return;
    await updateStage.mutateAsync({
      stageId: editingStage.id,
      patch: { name: renameText.trim(), notifyOnEntry },
    });
    setEditingStage(null);
  };

  const renderStageGroup = (title: string, items: PipelineStage[]) => (
    <div className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-ink">{title}</h3>
        <span className="text-xs text-muted tabular-metrics">{items.length} stages</span>
      </div>
      <div className="space-y-2">
        {items.map((st, idx) => (
          <div
            key={st.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-canvas/60 px-3.5 py-2.5"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-muted">#{idx + 1}</span>
                <p className="text-xs sm:text-sm font-medium text-ink truncate">{st.name}</p>
                {st.notifyOnEntry && <StatusBadge label="Email Notify" tone="lime" dot={false} />}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                disabled={idx === 0}
                onClick={() => reorderStage.mutate({ stageId: st.id, direction: "up" })}
                title="Move stage up"
              >
                <Icon name="arrow-up" size={14} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={idx === items.length - 1}
                onClick={() => reorderStage.mutate({ stageId: st.id, direction: "down" })}
                title="Move stage down"
              >
                <Icon name="arrow-down" size={14} />
              </Button>
              <Button variant="outline" size="sm" onClick={() => openEditStage(st)} title="Edit stage">
                <Icon name="pencil" size={14} />
              </Button>
              {!st.isDefault && !st.isTerminalWon && !st.isTerminalLost && (
                <Button variant="danger" size="sm" onClick={() => deleteStage.mutate(st.id)} title="Delete custom stage">
                  <Icon name="trash" size={14} />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Settings &amp; Setup</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted">
          Cloud calling integrations, custom Pipeline Stage Builder &amp; editable White-Label Branding.
        </p>
      </header>

      <SegmentTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "calling", label: "Calling Integrations" },
          { value: "pipeline", label: "Stage Builder" },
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

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {renderStageGroup("Lead Funnel Stages", sortedLeadStages)}
            {renderStageGroup("Customer Portal Milestones", sortedCustStages)}
          </div>
        </div>
      )}

      {tab === "branding" && (
        <form
          onSubmit={brandForm.handleSubmit(async (values) => {
            await saveBranding.mutateAsync({
              companyName: values.companyName,
              portalSubtitle: values.portalSubtitle,
              customDomain: values.customDomain,
              pwaEnabled: values.pwaEnabled,
              logoUrl: branding?.logoUrl ?? DEFAULT_BRAND_SETTINGS.logoUrl,
              primaryAccentHex: branding?.primaryAccentHex ?? DEFAULT_BRAND_SETTINGS.primaryAccentHex,
            });
          })}
          className="rounded-[24px] border border-line bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-4 max-w-3xl"
        >
          <div>
            <h2 className="text-base font-medium text-ink">Organization Branding &amp; Portal Identity</h2>
            <p className="text-xs text-muted">Update client-facing labels, custom domain &amp; PWA install manifest status.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Company Name" required error={brandForm.formState.errors.companyName?.message}>
              <Input {...brandForm.register("companyName")} />
            </FormField>
            <FormField label="Custom Portal Domain" required error={brandForm.formState.errors.customDomain?.message}>
              <Input {...brandForm.register("customDomain")} className="font-mono" />
            </FormField>
          </div>

          <FormField label="Customer Portal Subtitle" required error={brandForm.formState.errors.portalSubtitle?.message}>
            <Input {...brandForm.register("portalSubtitle")} />
          </FormField>

          <div className="rounded-2xl border border-line bg-surface-muted/40 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-ink">Installable Web App (PWA)</p>
              <p className="text-xs text-muted">Active Theme: Light Green (#D2EE39 + #1B3B2B)</p>
            </div>
            <Controller
              name="pwaEnabled"
              control={brandForm.control}
              render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="PWA Enabled" />}
            />
          </div>

          <div className="flex justify-end border-t border-line pt-4">
            <Button type="submit" variant="lime" disabled={saveBranding.isPending}>
              {saveBranding.isPending ? "Saving..." : "Save Branding Settings"}
            </Button>
          </div>
        </form>
      )}

      <Modal
        open={Boolean(editingStage)}
        onClose={() => setEditingStage(null)}
        title="Edit Stage Configuration"
        subtitle={editingStage ? `${editingStage.scope} pipeline stage` : ""}
      >
        <form onSubmit={handleSaveStageEdit} className="space-y-4">
          <FormField label="Stage Name" required>
            <Input value={renameText} onChange={(e) => setRenameText(e.target.value)} required />
          </FormField>
          <Switch
            checked={notifyOnEntry}
            onChange={setNotifyOnEntry}
            label="Trigger status notification email on stage entry"
          />
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button variant="ghost" onClick={() => setEditingStage(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="lime" disabled={updateStage.isPending}>
              {updateStage.isPending ? "Saving..." : "Save Stage"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
