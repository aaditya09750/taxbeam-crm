"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib";
import { Icon } from "../Icon";
import { Select } from "../Select";
import { Tooltip } from "../Tooltip";

export interface PaginationState<T> {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startItem: number;
  endItem: number;
  pageItems: T[];
  setPage: (next: number) => void;
  setPageSize: (nextSize: number) => void;
}

/**
 * Computes clamped slice & page bounds cleanly without state-sync effects.
 */
export function useClientPagination<T>(items: T[], defaultPageSize = 10): PaginationState<T> {
  const [page, setPageRaw] = useState(1);
  const [pageSize, setPageSizeRaw] = useState(defaultPageSize);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (safePage - 1) * pageSize;

  const pageItems = useMemo(() => items.slice(startIndex, startIndex + pageSize), [items, startIndex, pageSize]);

  const setPage = (next: number) => {
    setPageRaw(Math.min(Math.max(1, next), totalPages));
  };

  const setPageSize = (nextSize: number) => {
    setPageSizeRaw(nextSize);
    setPageRaw(1);
  };

  return {
    page: safePage,
    pageSize,
    totalItems,
    totalPages,
    startItem: totalItems === 0 ? 0 : startIndex + 1,
    endItem: Math.min(totalItems, startIndex + pageItems.length),
    pageItems,
    setPage,
    setPageSize,
  };
}

interface PaginationControlsProps {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startItem: number;
  endItem: number;
  pageSizeOptions?: number[];
  onPageChange: (next: number) => void;
  onPageSizeChange: (nextSize: number) => void;
}

function buildPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  if (current <= 2) {
    return [1, 2, "ellipsis", total];
  }
  if (current >= total - 1) {
    return [1, "ellipsis", total - 1, total];
  }
  return [1, "ellipsis", current - 1, current, current + 1, "ellipsis", total];
}

export function PaginationControls({
  page,
  pageSize,
  totalItems,
  totalPages,
  startItem,
  endItem,
  pageSizeOptions = [10, 20, 50],
  onPageChange,
  onPageSizeChange,
}: PaginationControlsProps) {
  const minThreshold = pageSizeOptions[0] ?? 10;
  if (totalItems <= minThreshold && totalPages <= 1) {
    return null;
  }

  const pageTokens = buildPageNumbers(page, totalPages);
  const rowSizeOptions = pageSizeOptions.map((opt) => ({
    value: String(opt),
    label: `${opt} / page`,
  }));

  return (
    <div className="flex flex-col gap-3 rounded-[22px] border border-line bg-surface px-4 py-3 text-xs shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
      {/* Left summary + Custom Rows Selector */}
      <div className="flex flex-wrap items-center gap-3 text-muted tabular-metrics">
        <span>
          Showing{" "}
          <strong className="font-medium text-ink">
            {startItem}–{endItem}
          </strong>{" "}
          of <strong className="font-medium text-ink">{totalItems}</strong>
        </span>

        <div className="flex items-center gap-2">
          <span>Rows</span>
          <div className="w-[108px]">
            <Select
              size="sm"
              pill
              menuPlacement="auto"
              ariaLabel="Rows per page"
              value={String(pageSize)}
              onChange={(val) => onPageSizeChange(Number(val))}
              options={rowSizeOptions}
            />
          </div>
        </div>
      </div>

      {/* Right Compact Pagination Strip */}
      <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
        <Tooltip content="First page" disabled={page <= 1}>
          <button
            type="button"
            onClick={() => onPageChange(1)}
            disabled={page <= 1}
            aria-label="First page"
            className="grid size-9 place-items-center rounded-[12px] border border-line-strong bg-surface text-ink transition-colors hover:border-lime-ring hover:bg-surface-muted disabled:pointer-events-none disabled:opacity-40"
          >
            <Icon name="chevrons-left" size={14} />
          </button>
        </Tooltip>

        <Tooltip content="Previous page" disabled={page <= 1}>
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Previous page"
            className="grid size-9 place-items-center rounded-[12px] border border-line-strong bg-surface text-ink transition-colors hover:border-lime-ring hover:bg-surface-muted disabled:pointer-events-none disabled:opacity-40"
          >
            <Icon name="chevron-left" size={14} />
          </button>
        </Tooltip>

        {pageTokens.map((token, idx) =>
          token === "ellipsis" ? (
            <span key={`e-${idx}`} className="px-1.5 text-subtle select-none">
              ...
            </span>
          ) : (
            <button
              key={token}
              type="button"
              onClick={() => onPageChange(token)}
              aria-current={token === page ? "page" : undefined}
              className={cn(
                "grid size-9 place-items-center rounded-[12px] border text-xs tabular-metrics transition-all",
                token === page
                  ? "border-lime-ring bg-lime font-semibold text-ink shadow-2xs"
                  : "border-line bg-surface-muted/60 text-ink-soft hover:border-line-strong hover:bg-surface hover:text-ink",
              )}
            >
              {token}
            </button>
          ),
        )}

        <Tooltip content="Next page" disabled={page >= totalPages}>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            aria-label="Next page"
            className="grid size-9 place-items-center rounded-[12px] border border-line-strong bg-surface text-ink transition-colors hover:border-lime-ring hover:bg-surface-muted disabled:pointer-events-none disabled:opacity-40"
          >
            <Icon name="chevron-right" size={14} />
          </button>
        </Tooltip>

        <Tooltip content="Last page" disabled={page >= totalPages}>
          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            disabled={page >= totalPages}
            aria-label="Last page"
            className="grid size-9 place-items-center rounded-[12px] border border-line-strong bg-surface text-ink transition-colors hover:border-lime-ring hover:bg-surface-muted disabled:pointer-events-none disabled:opacity-40"
          >
            <Icon name="chevrons-right" size={14} />
          </button>
        </Tooltip>
      </div>
    </div>
  );
}
