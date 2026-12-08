"use client";

import { useState } from "react";
import { cn } from "@/lib";
import type { StageDistributionItem } from "@/types";
import { Icon, Tooltip } from "@/components/ui";

interface PipelinePillarsCardProps {
  items: StageDistributionItem[];
  overdueFollowUps: number;
  totalLeads: number;
}

export function PipelinePillarsCard({ items, overdueFollowUps, totalLeads }: PipelinePillarsCardProps) {
  const [selectedStageId, setSelectedStageId] = useState<string>("all");

  const safeTotal = Math.max(1, totalLeads);
  const selectedItem = items.find((s) => s.stageId === selectedStageId) ?? null;

  const progressedCount = items
    .filter(
      (s) =>
        /qualified|proposal|converted|won/i.test(s.stageName) || ["forest", "warning", "positive"].includes(s.tone),
    )
    .reduce((sum, s) => sum + s.count, 0);

  const lostCount = items
    .filter((s) => /lost/i.test(s.stageName) || s.tone === "danger")
    .reduce((sum, s) => sum + s.count, 0);

  const primaryPct = selectedItem
    ? Math.round((selectedItem.count / safeTotal) * 100)
    : Math.round((progressedCount / safeTotal) * 100);

  const secondaryPct = selectedItem
    ? Math.max(0, 100 - primaryPct)
    : Math.min(100, Math.round(((overdueFollowUps + lostCount) / safeTotal) * 100));

  const primaryHeight = Math.max(42, Math.min(176, Math.round((Math.max(12, primaryPct) / 100) * 176)));
  const secondaryHeight = Math.max(32, Math.min(130, Math.round((Math.max(8, secondaryPct) / 100) * 150)));

  const stageChips = items.slice(0, 4);
  const activeChipLabel = selectedItem ? selectedItem.stageName : "All Pipeline";

  return (
    <section
      aria-label="Pipeline momentum pillars"
      className="relative flex min-h-[340px] sm:min-h-[385px] flex-col justify-between overflow-hidden rounded-[26px] sm:rounded-[30px] border border-line/90 bg-surface p-5 shadow-[var(--shadow-card)] min-w-0"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-normal text-ink truncate">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-lime-tint text-olive-stroke">
            <Icon name="git-branch" size={13} />
          </span>
          <span className="truncate">{activeChipLabel}</span>
        </h2>
        <span className="text-[11px] text-muted tabular-metrics shrink-0">{totalLeads} leads</span>
      </div>

      {/* Sculpted CoinUnity-style Vertical Gradient Pillars */}
      <div key={selectedStageId} className="my-auto flex items-end gap-3 px-2 pt-6 pb-2 h-[228px]">
        <div className="flex flex-1 flex-col min-w-0">
          <span className="text-xs text-muted truncate">{selectedItem ? "Stage Share" : "Active / Won"}</span>
          <strong className="mt-1 mb-2.5 text-lg sm:text-xl font-normal tracking-tight text-ink tabular-metrics">
            {primaryPct.toFixed(1)}%
          </strong>
          <div
            style={{ height: `${primaryHeight}px` }}
            className="tb-grow-bar w-full rounded-[14px] border border-lime-ring/45 bg-gradient-to-b from-[#d2ee39] via-[#c1e036] to-[#a7c441]"
          />
        </div>

        <div className="flex flex-1 flex-col min-w-0">
          <span className="text-xs text-muted truncate">{selectedItem ? "Rest Funnel" : "Follow-Up Risk"}</span>
          <strong className="mt-1 mb-2.5 text-lg sm:text-xl font-normal tracking-tight text-ink tabular-metrics">
            {secondaryPct.toFixed(1)}%
          </strong>
          <div
            style={{ height: `${secondaryHeight}px`, animationDelay: "120ms" }}
            className="tb-grow-bar w-full rounded-[14px] border border-coral/35 bg-gradient-to-b from-[#f7a3a5] to-[#e48d91]"
          />
        </div>
      </div>

      {/* Bottom Interactive Stage Filter Pills (mirroring CoinUnity Exchange Switcher) */}
      <div className="flex items-center gap-1.5 pt-2">
        <button
          type="button"
          onClick={() => setSelectedStageId("all")}
          className={cn(
            "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs transition-all",
            selectedStageId === "all"
              ? "border-lime-ring/70 bg-lime-tint font-medium text-ink"
              : "border-line bg-surface-muted/70 text-muted hover:text-ink",
          )}
        >
          <span className="size-1.5 rounded-full bg-olive-stroke" />
          <span>All</span>
        </button>

        <div className="flex flex-1 items-center justify-end gap-1 overflow-x-auto scrollbar-none">
          {stageChips.map((stage) => {
            const active = selectedStageId === stage.stageId;
            return (
              <Tooltip key={stage.stageId} content={`${stage.stageName} (${stage.count})`}>
                <button
                  type="button"
                  onClick={() => setSelectedStageId(active ? "all" : stage.stageId)}
                  className={cn(
                    "grid h-9 min-w-9 shrink-0 place-items-center rounded-full border px-2.5 text-[11px] tabular-metrics transition-all",
                    active
                      ? "border-lime-ring bg-lime text-ink font-medium"
                      : "border-transparent bg-surface-muted/75 text-muted hover:border-line-strong hover:text-ink",
                  )}
                >
                  {stage.stageName.slice(0, 3)}
                </button>
              </Tooltip>
            );
          })}
        </div>
      </div>
    </section>
  );
}
