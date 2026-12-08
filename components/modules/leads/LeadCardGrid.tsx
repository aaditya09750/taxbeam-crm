"use client";

import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { cn, formatCurrencyInr } from "@/lib";
import type { Lead } from "@/types";
import { ClickToCallButton } from "@/components/shared";
import { Button, Icon, PaginationControls, StatusBadge, useClientPagination } from "@/components/ui";

interface LeadCardGridProps {
  leads: Lead[];
  stageNameById: Record<string, string>;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onOpenDrawer: (lead: Lead) => void;
  onConvert: (lead: Lead) => void;
}

export function LeadCardGrid({
  leads,
  stageNameById,
  selectedIds,
  onToggleSelect,
  onOpenDrawer,
  onConvert,
}: LeadCardGridProps) {
  const pagination = useClientPagination(leads, 12);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {pagination.pageItems.map((lead) => {
          const selected = selectedIds.includes(lead.id);
          return (
            <article
              key={lead.id}
              className={cn(
                "rounded-[24px] border bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] transition-all flex flex-col justify-between gap-4",
                selected ? "border-lime-ring bg-lime-tint/20" : "border-line hover:border-lime-ring/70",
              )}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <button
                      type="button"
                      aria-label={`Select ${lead.fullName}`}
                      onClick={() => onToggleSelect(lead.id)}
                      className={cn(
                        "mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border transition-colors",
                        selected ? "border-olive-stroke bg-lime text-ink" : "border-line-strong bg-surface",
                      )}
                    >
                      {selected && <Icon name="check" size={13} />}
                    </button>
                    <div className="min-w-0">
                      <Link
                        href={`${APP_ROUTES.LEADS}/${lead.id}`}
                        className="text-sm font-medium text-ink hover:text-forest hover:underline block truncate"
                      >
                        {lead.fullName}
                      </Link>
                      <p className="text-xs text-muted truncate">
                        {lead.leadCode} • {lead.businessName}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-full border border-lime-ring/60 bg-lime-tint px-2.5 py-0.5 text-[11px] font-medium text-forest tabular-metrics shrink-0">
                    Score {lead.leadScore ?? 60}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge label={stageNameById[lead.stageId] ?? "Stage"} tone="lime" />
                  <StatusBadge
                    label={lead.temperature}
                    tone={lead.temperature === "HOT" ? "danger" : lead.temperature === "WARM" ? "warning" : "neutral"}
                  />
                  {lead.convertedCustomerId && <StatusBadge label="Converted" tone="positive" />}
                </div>

                <div className="rounded-[16px] bg-canvas/80 p-3 text-xs space-y-1">
                  <p className="font-medium text-ink truncate">{lead.serviceCategory}</p>
                  <div className="flex items-center justify-between gap-2 text-muted tabular-metrics">
                    <span className="truncate">{lead.phone}</span>
                    <span className="font-medium text-forest">{formatCurrencyInr(lead.estimatedValueInr)}</span>
                  </div>
                  <p className="text-[11px] text-subtle truncate">
                    Owner: {lead.assignedToName ?? "Unassigned"} {lead.city ? `• ${lead.city}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
                <ClickToCallButton
                  entityType="LEAD"
                  entityId={lead.id}
                  entityName={lead.fullName}
                  phoneNumber={lead.phone}
                  compact
                />
                <div className="flex items-center gap-1.5">
                  {!lead.convertedCustomerId && (
                    <Button size="sm" variant="outline" onClick={() => onConvert(lead)}>
                      Convert
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => onOpenDrawer(lead)}>
                    Quick View
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <PaginationControls
        page={pagination.page}
        pageSize={pagination.pageSize}
        totalItems={pagination.totalItems}
        totalPages={pagination.totalPages}
        startItem={pagination.startItem}
        endItem={pagination.endItem}
        pageSizeOptions={[12, 24, 48]}
        onPageChange={pagination.setPage}
        onPageSizeChange={pagination.setPageSize}
      />
    </div>
  );
}
