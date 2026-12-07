import type { StageDistributionItem } from "@/types";

export function StageDistributionCard({ items }: { items: StageDistributionItem[] }) {
  const max = Math.max(1, ...items.map((item) => item.count));

  return (
    <section className="rounded-[24px] sm:rounded-[28px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] min-w-0">
      <h2 className="text-sm font-medium text-ink">Pipeline Stage Split</h2>
      <p className="mt-0.5 text-xs text-muted">Active distribution across configurable CRM stages</p>

      <div className="mt-5 space-y-3.5">
        {items.map((item) => {
          const widthPct = Math.max(10, Math.round((item.count / max) * 100));
          return (
            <div key={item.stageId} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-ink-soft truncate">{item.stageName}</span>
                <span className="font-medium text-ink tabular-metrics">{item.count}</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-lime to-forest-soft transition-all"
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
