"use client";

import { useState } from "react";
import { useLeadMutations, useLeadsQuery, useStagesQuery } from "@/hooks";
import { formatCurrencyInr } from "@/lib";
import { ClickToCallButton } from "@/components/shared";
import { SegmentTabs, Select, StatusBadge } from "@/components/ui";

export function PipelineContent() {
  const { data: leads = [] } = useLeadsQuery();
  const { data: stages = [] } = useStagesQuery();
  const { updateLeadStage } = useLeadMutations();

  const leadStages = stages.filter((s) => s.scope === "LEAD").sort((a, b) => a.order - b.order);
  const [mobileStageId, setMobileStageId] = useState(leadStages[0]?.id ?? "stg-lead-new");

  const activeMobileStage = leadStages.find((s) => s.id === mobileStageId) ?? leadStages[0];

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink">Sales Pipeline</h1>
        <p className="mt-0.5 text-xs sm:text-sm text-muted">
          Track and advance deals across Tax Beam&apos;s configurable pipeline stages.
        </p>
      </header>

      {/* Mobile Stage Switcher (<md) */}
      <div className="md:hidden space-y-3">
        <SegmentTabs
          value={activeMobileStage?.id ?? ""}
          onChange={setMobileStageId}
          options={leadStages.map((s) => ({
            value: s.id,
            label: `${s.name} (${leads.filter((l) => l.stageId === s.id).length})`,
          }))}
        />

        <div className="space-y-3">
          {leads
            .filter((l) => l.stageId === activeMobileStage?.id)
            .map((lead) => (
              <div
                key={lead.id}
                className="rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-ink">{lead.fullName}</p>
                    <p className="text-xs text-muted">{lead.businessName}</p>
                  </div>
                  <StatusBadge label={lead.temperature} tone={lead.temperature === "HOT" ? "danger" : "lime"} />
                </div>
                <Select
                  value={lead.stageId}
                  onChange={(toStageId) => updateLeadStage.mutate({ leadId: lead.id, toStageId })}
                  options={leadStages.map((s) => ({ value: s.id, label: s.name }))}
                />
              </div>
            ))}
        </div>
      </div>

      {/* Tablet / Desktop Horizontal Kanban Board (md+) */}
      <div className="scrollbar-thin hidden md:flex gap-4 overflow-x-auto pb-3">
        {leadStages.map((stage) => {
          const cards = leads.filter((l) => l.stageId === stage.id);
          return (
            <div
              key={stage.id}
              className="w-72 lg:w-80 shrink-0 rounded-[24px] border border-line bg-surface-muted/70 p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 px-1">
                <StatusBadge label={stage.name} tone={stage.colorTone} />
                <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium text-ink tabular-metrics border border-line">
                  {cards.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {cards.length === 0 ? (
                  <div className="rounded-[18px] border border-dashed border-line-strong bg-surface/60 p-5 text-center text-xs text-muted">
                    No leads in {stage.name}
                  </div>
                ) : (
                  cards.map((lead) => (
                    <div
                      key={lead.id}
                      className="rounded-[18px] border border-line bg-surface p-3.5 shadow-[var(--shadow-card)] space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">{lead.fullName}</p>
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

                      <div className="flex items-center justify-between text-xs text-muted">
                        <span>{lead.assignedToName ?? "Unassigned"}</span>
                        <span className="font-medium text-ink tabular-metrics">
                          {formatCurrencyInr(lead.estimatedValueInr)}
                        </span>
                      </div>

                      <Select
                        value={lead.stageId}
                        onChange={(toStageId) => updateLeadStage.mutate({ leadId: lead.id, toStageId })}
                        options={leadStages.map((s) => ({ value: s.id, label: s.name }))}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
