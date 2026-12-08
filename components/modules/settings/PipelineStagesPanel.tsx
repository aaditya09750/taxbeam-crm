"use client";

import { useState } from "react";
import { useLeadMutations, useOperationsSuiteMutations, useStagesQuery } from "@/hooks";
import type { PipelineStage } from "@/types";
import { Button, FormField, Icon, Input, Modal, Select, StatusBadge, Switch, Tooltip } from "@/components/ui";

const TONE_OPTIONS: Array<{ value: PipelineStage["colorTone"]; label: string }> = [
  { value: "lime", label: "Lime (Primary)" },
  { value: "forest", label: "Forest Green" },
  { value: "positive", label: "Success Green" },
  { value: "warning", label: "Amber Warning" },
  { value: "danger", label: "Coral / Lost" },
  { value: "neutral", label: "Neutral Slate" },
];

export function PipelineStagesPanel() {
  const { data: stages = [] } = useStagesQuery();
  const { addPipelineStage } = useLeadMutations();
  const { updateStage, reorderStage, deleteStage } = useOperationsSuiteMutations();

  const [newStageName, setNewStageName] = useState("");
  const [stageScope, setStageScope] = useState<"LEAD" | "CUSTOMER">("LEAD");
  const [newTone, setNewTone] = useState<PipelineStage["colorTone"]>("lime");
  const [addError, setAddError] = useState<string | null>(null);

  const [editingStage, setEditingStage] = useState<PipelineStage | null>(null);
  const [renameText, setRenameText] = useState("");
  const [editTone, setEditTone] = useState<PipelineStage["colorTone"]>("lime");
  const [notifyOnEntry, setNotifyOnEntry] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const sortedLeadStages = stages.filter((s) => s.scope === "LEAD").sort((a, b) => a.order - b.order);
  const sortedCustStages = stages.filter((s) => s.scope === "CUSTOMER").sort((a, b) => a.order - b.order);

  const handleAddStage = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newStageName.trim();
    if (cleanName.length < 2) {
      setAddError("Stage name must be at least 2 characters.");
      return;
    }
    setAddError(null);
    try {
      await addPipelineStage.mutateAsync({
        name: cleanName,
        scope: stageScope,
        colorTone: newTone,
        notifyOnEntry: false,
      });
      setNewStageName("");
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Could not add stage.");
    }
  };

  const openEditStage = (stage: PipelineStage) => {
    setEditingStage(stage);
    setRenameText(stage.name);
    setEditTone(stage.colorTone);
    setNotifyOnEntry(Boolean(stage.notifyOnEntry));
    setEditError(null);
  };

  const handleSaveStageEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStage) return;
    const cleanRename = renameText.trim();
    if (cleanRename.length < 2) {
      setEditError("Stage name must be at least 2 characters.");
      return;
    }
    setEditError(null);
    try {
      await updateStage.mutateAsync({
        stageId: editingStage.id,
        patch: { name: cleanRename, colorTone: editTone, notifyOnEntry },
      });
      setEditingStage(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Could not update stage.");
    }
  };

  const renderGroup = (title: string, items: PipelineStage[]) => (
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
            <div className="min-w-0 flex items-center gap-2">
              <span className="text-xs font-mono text-muted">#{idx + 1}</span>
              <StatusBadge label={st.name} tone={st.colorTone} dot />
              {st.notifyOnEntry && <StatusBadge label="Email Notify" tone="neutral" dot={false} />}
            </div>
            <div className="flex items-center gap-1">
              <Tooltip content="Move stage up" disabled={idx === 0}>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={idx === 0}
                  onClick={() => reorderStage.mutate({ stageId: st.id, direction: "up" })}
                >
                  <Icon name="arrow-up" size={14} />
                </Button>
              </Tooltip>
              <Tooltip content="Move stage down" disabled={idx === items.length - 1}>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={idx === items.length - 1}
                  onClick={() => reorderStage.mutate({ stageId: st.id, direction: "down" })}
                >
                  <Icon name="arrow-down" size={14} />
                </Button>
              </Tooltip>
              <Tooltip content="Edit stage">
                <Button variant="outline" size="sm" onClick={() => openEditStage(st)}>
                  <Icon name="pencil" size={14} />
                </Button>
              </Tooltip>
              {!st.isDefault && !st.isTerminalWon && !st.isTerminalLost && (
                <Tooltip content="Delete custom stage">
                  <Button variant="danger" size="sm" onClick={() => deleteStage.mutate(st.id)}>
                    <Icon name="trash" size={14} />
                  </Button>
                </Tooltip>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <form
        noValidate
        onSubmit={handleAddStage}
        className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-3"
      >
        <h2 className="text-sm font-medium text-ink">Add Custom Pipeline Stage</h2>
        {addError && <p className="text-xs text-danger">{addError}</p>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            placeholder="e.g. ITR Docs Verification"
            maxLength={50}
            hasError={Boolean(addError)}
            value={newStageName}
            onChange={(e) => {
              setNewStageName(e.target.value);
              setAddError(null);
            }}
          />
          <Select
            value={stageScope}
            onChange={(v) => setStageScope(v as "LEAD" | "CUSTOMER")}
            options={[
              { value: "LEAD", label: "Lead Sales Stage" },
              { value: "CUSTOMER", label: "Customer Portal Milestone" },
            ]}
          />
          <Select
            value={newTone}
            onChange={(v) => setNewTone(v as PipelineStage["colorTone"])}
            options={TONE_OPTIONS}
          />
          <Button type="submit" variant="lime" className="w-full">
            <Icon name="plus" size={14} />
            <span>Add Stage</span>
          </Button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {renderGroup("Lead Funnel Stages", sortedLeadStages)}
        {renderGroup("Customer Portal Milestones", sortedCustStages)}
      </div>

      <Modal
        open={Boolean(editingStage)}
        onClose={() => setEditingStage(null)}
        title="Edit Stage Configuration"
        subtitle={editingStage ? `${editingStage.scope} pipeline stage` : ""}
      >
        <form noValidate onSubmit={handleSaveStageEdit} className="space-y-4">
          <FormField label="Stage Name" required error={editError ?? undefined}>
            <Input
              value={renameText}
              maxLength={50}
              hasError={Boolean(editError)}
              onChange={(e) => {
                setRenameText(e.target.value);
                setEditError(null);
              }}
            />
          </FormField>
          <FormField label="Badge Tone">
            <Select
              value={editTone}
              onChange={(v) => setEditTone(v as PipelineStage["colorTone"])}
              options={TONE_OPTIONS}
            />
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
