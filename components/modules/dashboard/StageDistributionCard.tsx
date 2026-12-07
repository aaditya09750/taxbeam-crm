import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { cn, formatCurrencyInr } from "@/lib";
import type { StageDistributionItem } from "@/types";

interface StageDistributionCardProps {
  items: StageDistributionItem[];
  totalLeads?: number;
  conversionRate?: number;
  pipelineValueInr?: number;
}

const TONE_FILL: Record<string, string> = {
  lime: "bg-lime border border-lime-ring/70",
  neutral: "bg-subtle",
  forest: "bg-forest",
  warning: "bg-warning",
  positive: "bg-positive",
  danger: "bg-danger",
};

const TONE_DOT: Record<string, string> = {
  lime: "bg-lime border border-forest/40",
  neutral: "bg-subtle",
  forest: "bg-forest",
  warning: "bg-warning",
  positive: "bg-positive",
  danger: "bg-danger",
};

export function StageDistributionCard({
  items,
  totalLeads,
  conversionRate = 0,
  pipelineValueInr = 0,
}: StageDistributionCardProps) {
  const sumFromItems = items.reduce((acc, item) => acc + item.count, 0);
  const denominator = Math.max(1, totalLeads ?? sumFromItems);

  return (
    <section className="rounded-[24px] sm:rounded-[28px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] flex flex-col justify-between min-w-0">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-medium tracking-tight text-ink">Lead Stage Distribution</h2>
            <p className="mt-0.5 text-xs text-muted">Proportional funnel share across active stages</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-ring/60 bg-lime-tint px-2.5 py-0.5 text-[11px] font-medium text-forest tabular-metrics">
              <span className="size-1.5 rounded-full bg-forest" />
              {conversionRate}% converted
            </span>
            {pipelineValueInr > 0 && (
              <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-ink tabular-metrics">
                {formatCurrencyInr(pipelineValueInr)}
              </span>
            )}
          </div>
        </div>

        {/* Multi-segment proportional funnel overview */}
        <div
          aria-label="Pipeline stage proportion overview"
          className="mt-4 flex h-3 w-full items-center gap-0.5 overflow-hidden rounded-full bg-surface-muted p-0.5"
        >
          {items
            .filter((item) => item.count > 0)
            .map((item) => {
              const sharePct = Math.max(6, Math.round((item.count / denominator) * 100));
              return (
                <div
                  key={item.stageId}
                  title={`${item.stageName}: ${item.count}`}
                  className={cn("h-full rounded-full transition-all duration-500", TONE_FILL[item.tone] ?? "bg-forest")}
                  style={{ width: `${sharePct}%` }}
                />
              );
            })}
        </div>

        {/* Stage-by-stage breakdown */}
        <div className="mt-4 space-y-3">
          {items.map((item) => {
            const sharePct = sumFromItems > 0 ? Math.round((item.count / denominator) * 100) : 0;
            const barWidth = item.count > 0 ? Math.max(8, sharePct) : 0;

            return (
              <Link
                key={item.stageId}
                href={APP_ROUTES.LEADS}
                className="group block rounded-[14px] p-1.5 -mx-1.5 transition-colors hover:bg-surface-hover"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 min-w-0 font-medium text-ink-soft group-hover:text-ink">
                    <span className={cn("size-2 shrink-0 rounded-full", TONE_DOT[item.tone] ?? "bg-forest")} />
                    <span className="truncate">{item.stageName}</span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0 tabular-metrics">
                    <span className="text-[11px] text-muted">{sharePct}%</span>
                    <span
                      className={cn(
                        "min-w-6 text-right font-medium",
                        item.count > 0 ? "text-ink" : "text-subtle",
                      )}
                    >
                      {item.count}
                    </span>
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      TONE_FILL[item.tone] ?? "bg-forest",
                    )}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3 text-xs">
        <span className="text-muted tabular-metrics">{sumFromItems} active pipeline leads</span>
        <Link href={APP_ROUTES.PIPELINE} className="font-medium text-forest hover:underline">
          Open Kanban Pipeline
        </Link>
      </div>
    </section>
  );
}
