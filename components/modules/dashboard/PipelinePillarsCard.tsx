"use client";

import { useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { cn, formatCurrencyInr } from "@/lib";
import type { StageDistributionItem } from "@/types";
import { Icon, Tooltip } from "@/components/ui";

interface PipelinePillarsCardProps {
  items: StageDistributionItem[];
  overdueFollowUps: number;
  totalLeads: number;
}

export function PipelinePillarsCard({ items, overdueFollowUps, totalLeads }: PipelinePillarsCardProps) {
  const [selectedStageId, setSelectedStageId] = useState<string>("all");
  const [hoveredPillar, setHoveredPillar] = useState<"primary" | "secondary" | null>(null);

  const safeTotal = Math.max(1, totalLeads);
  const selectedItem = items.find((s) => s.stageId === selectedStageId) ?? null;

  const progressedItems = items.filter(
    (s) => /qualified|proposal|converted|won/i.test(s.stageName) || ["forest", "warning", "positive"].includes(s.tone),
  );
  const progressedCount = progressedItems.reduce((sum, s) => sum + s.count, 0);
  const progressedValueInr = progressedItems.reduce((sum, s) => sum + (s.valueInr ?? 0), 0);

  const totalPipelineValueInr = items.reduce((sum, s) => sum + (s.valueInr ?? 0), 0);

  const lostItems = items.filter((s) => /lost/i.test(s.stageName) || s.tone === "danger");
  const lostCount = lostItems.reduce((sum, s) => sum + s.count, 0);

  const primaryCount = selectedItem ? selectedItem.count : progressedCount;
  const primaryValueInr = selectedItem ? (selectedItem.valueInr ?? 0) : progressedValueInr;

  const primaryPct = totalLeads > 0 ? Math.round((primaryCount / safeTotal) * 1000) / 10 : 0;
  const secondaryPct = selectedItem
    ? Math.max(0, Math.round((100 - primaryPct) * 10) / 10)
    : totalLeads > 0
      ? Math.min(100, Math.round(((overdueFollowUps + lostCount) / safeTotal) * 1000) / 10)
      : 0;

  const otherStagesCount = Math.max(0, totalLeads - primaryCount);
  const otherStagesValueInr = Math.max(0, totalPipelineValueInr - primaryValueInr);

  const primaryHeight = Math.max(36, Math.min(176, Math.round((Math.max(8, primaryPct) / 100) * 176)));
  const secondaryHeight = Math.max(28, Math.min(130, Math.round((Math.max(6, secondaryPct) / 100) * 150)));

  const stageChips = items.slice(0, 4);
  const activeChipLabel = selectedItem ? selectedItem.stageName : "All Pipeline";

  return (
    <section
      aria-label="Pipeline momentum pillars"
      onPointerLeave={() => setHoveredPillar(null)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setHoveredPillar(null);
        }
      }}
      className="relative flex min-h-[340px] sm:min-h-[385px] flex-col justify-between overflow-hidden rounded-[26px] sm:rounded-[30px] border border-line/90 bg-surface p-5 shadow-[var(--shadow-card)] min-w-0"
    >
      <div onMouseEnter={() => setHoveredPillar(null)} className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-normal text-ink truncate">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-lime-tint text-olive-stroke">
            <Icon name="git-branch" size={13} />
          </span>
          <span className="truncate">{activeChipLabel}</span>
        </h2>
        <span className="text-[11px] text-muted tabular-metrics shrink-0">{totalLeads} leads</span>
      </div>

      {/* Middle-Card Style Frosted Hover Callout Box (Visible Strictly On Bar Hover) */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-3.5 top-14 z-20 rounded-[20px] border border-line-strong/80 bg-[radial-gradient(ellipse_at_78%_95%,rgba(210,238,57,0.3),transparent_75%),rgba(255,255,255,0.92)] p-3.5 backdrop-blur-md shadow-[var(--shadow-float)] transition-all duration-150",
          hoveredPillar ? "opacity-100 scale-100" : "opacity-0 scale-95",
        )}
      >
        {hoveredPillar === "primary" ? (
          <>
            <p className="text-[11px] font-medium text-muted truncate">
              {selectedItem ? selectedItem.stageName : "Active / Won"} • {primaryCount} of {totalLeads} leads
            </p>
            <div className="mt-2.5 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <span className="block text-[11px] text-muted truncate">
                  {formatCurrencyInr(primaryValueInr)} value
                </span>
                <strong className="block text-lg font-normal tracking-tight text-ink tabular-metrics">
                  {primaryPct.toFixed(1)}%
                </strong>
              </div>
              <Link
                href={APP_ROUTES.PIPELINE}
                aria-label="Open pipeline stages"
                tabIndex={hoveredPillar === "primary" ? 0 : -1}
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full bg-lime text-ink shadow-xs transition-all hover:bg-lime-hover hover:-rotate-6",
                  hoveredPillar ? "pointer-events-auto" : "pointer-events-none",
                )}
              >
                <Icon name="arrow-up-right" size={16} />
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="text-[11px] font-medium text-muted truncate">
              {selectedItem
                ? `Other Stages • ${otherStagesCount} leads`
                : `Follow-Up Risk • ${overdueFollowUps} overdue${lostCount > 0 ? `, ${lostCount} lost` : ""}`}
            </p>
            <div className="mt-2.5 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <span className="block text-[11px] text-muted truncate">
                  {selectedItem
                    ? `${formatCurrencyInr(otherStagesValueInr)} rest`
                    : `Across ${totalLeads} active leads`}
                </span>
                <strong className="block text-lg font-normal tracking-tight text-ink tabular-metrics">
                  {secondaryPct.toFixed(1)}%
                </strong>
              </div>
              <Link
                href={selectedItem ? APP_ROUTES.LEADS : APP_ROUTES.FOLLOW_UPS}
                aria-label={selectedItem ? "Open leads table" : "Open overdue follow-ups"}
                tabIndex={hoveredPillar === "secondary" ? 0 : -1}
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full bg-lime text-ink shadow-xs transition-all hover:bg-lime-hover hover:-rotate-6",
                  hoveredPillar ? "pointer-events-auto" : "pointer-events-none",
                )}
              >
                <Icon name="arrow-up-right" size={16} />
              </Link>
            </div>
          </>
        )}
      </div>

      {/* Sculpted CoinUnity-style Vertical Gradient Pillars */}
      <div key={selectedStageId} className="my-auto flex items-end gap-3 px-2 pt-6 pb-2 h-[228px]">
        <div
          tabIndex={0}
          onMouseEnter={() => setHoveredPillar("primary")}
          onFocus={() => setHoveredPillar("primary")}
          onClick={() => setHoveredPillar((prev) => (prev === "primary" ? null : "primary"))}
          className="group/bar flex flex-1 flex-col min-w-0 cursor-pointer focus-visible:outline-none"
        >
          <span className="text-xs text-muted truncate">{selectedItem ? "Stage Share" : "Active / Won"}</span>
          <strong className="mt-1 mb-2.5 text-lg sm:text-xl font-normal tracking-tight text-ink tabular-metrics">
            {primaryPct.toFixed(1)}%
          </strong>
          <div
            style={{ height: `${primaryHeight}px` }}
            className="tb-grow-bar w-full rounded-[14px] border border-lime-ring/45 bg-gradient-to-b from-[#d2ee39] via-[#c1e036] to-[#a7c441] transition-all duration-150 group-hover/bar:brightness-[0.98] group-hover/bar:ring-2 group-hover/bar:ring-lime-ring/70"
          />
        </div>

        <div
          tabIndex={0}
          onMouseEnter={() => setHoveredPillar("secondary")}
          onFocus={() => setHoveredPillar("secondary")}
          onClick={() => setHoveredPillar((prev) => (prev === "secondary" ? null : "secondary"))}
          className="group/bar flex flex-1 flex-col min-w-0 cursor-pointer focus-visible:outline-none"
        >
          <span className="text-xs text-muted truncate">{selectedItem ? "Rest Funnel" : "Follow-Up Risk"}</span>
          <strong className="mt-1 mb-2.5 text-lg sm:text-xl font-normal tracking-tight text-ink tabular-metrics">
            {secondaryPct.toFixed(1)}%
          </strong>
          <div
            style={{ height: `${secondaryHeight}px`, animationDelay: "120ms" }}
            className="tb-grow-bar w-full rounded-[14px] border border-coral/35 bg-gradient-to-b from-[#f7a3a5] to-[#e48d91] transition-all duration-150 group-hover/bar:brightness-[0.98] group-hover/bar:ring-2 group-hover/bar:ring-coral/60"
          />
        </div>
      </div>

      {/* Bottom Interactive Stage Filter Pills (mirroring CoinUnity Exchange Switcher) */}
      <div onMouseEnter={() => setHoveredPillar(null)} className="flex items-center gap-1.5 pt-2">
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
