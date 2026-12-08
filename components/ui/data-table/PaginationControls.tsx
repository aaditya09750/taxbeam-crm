"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib";
import { Icon } from "../Icon";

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
 * Computes clamped slice & page bounds without side-effect state sync issues.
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
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push("ellipsis");
  for (let p = left; p <= right; p += 1) pages.push(p);
  if (right < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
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

  return (
    <div className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3 text-muted tabular-metrics">
        <span>
          Showing{" "}
          <strong className="font-medium text-ink">
            {startItem}–{endItem}
          </strong>{" "}
          of <strong className="font-medium text-ink">{totalItems}</strong>
        </span>

        <label className="inline-flex items-center gap-1.5">
          <span>Rows:</span>
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-8 rounded-full border border-line-strong bg-surface-muted px-2.5 text-xs font-medium text-ink focus:border-lime-ring focus:outline-none"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt} / page
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="inline-flex h-8 items-center gap-1 rounded-full border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-muted disabled:pointer-events-none disabled:opacity-45"
        >
          <Icon name="chevron-left" size={14} />
          <span className="hidden sm:inline">Prev</span>
        </button>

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
                "grid h-8 min-w-8 place-items-center rounded-full border px-2 text-xs tabular-metrics transition-colors",
                token === page
                  ? "border-lime-ring bg-lime font-semibold text-ink"
                  : "border-line bg-surface-muted/70 text-ink-soft hover:border-line-strong hover:text-ink",
              )}
            >
              {token}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="inline-flex h-8 items-center gap-1 rounded-full border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-muted disabled:pointer-events-none disabled:opacity-45"
        >
          <span className="hidden sm:inline">Next</span>
          <Icon name="chevron-right" size={14} />
        </button>
      </div>
    </div>
  );
}
