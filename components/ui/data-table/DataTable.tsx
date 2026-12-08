"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib";
import { EmptyState } from "../EmptyState";
import type { IconName } from "../Icon";
import { PaginationControls, useClientPagination } from "./PaginationControls";

export interface DataColumn<T> {
  key: string;
  header: string;
  align?: "left" | "center" | "right";
  widthClass?: string;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: DataColumn<T>[];
  getRowKey: (row: T) => string;
  renderMobileCard: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: IconName;
  emptyAction?: ReactNode;
  paginate?: boolean;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
}

export function DataTable<T>({
  data,
  columns,
  getRowKey,
  renderMobileCard,
  onRowClick,
  emptyTitle = "No records found",
  emptyDescription = "Try clearing your filters or create a new record.",
  emptyIcon = "inbox",
  emptyAction,
  paginate = true,
  defaultPageSize = 10,
  pageSizeOptions = [10, 20, 50],
}: DataTableProps<T>) {
  const pagination = useClientPagination(data, defaultPageSize);
  const visibleRows = paginate ? pagination.pageItems : data;

  if (data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} icon={emptyIcon} action={emptyAction} />;
  }

  return (
    <div className="space-y-3">
      <div className="space-y-3 md:hidden">
        {visibleRows.map((row) => (
          <div key={getRowKey(row)}>{renderMobileCard(row)}</div>
        ))}
      </div>

      <div className="hidden md:block rounded-[24px] border border-line bg-surface p-3 shadow-[var(--shadow-card)]">
        <div className="scrollbar-thin overflow-x-auto pb-1">
          <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left">
            <thead>
              <tr>
                {columns.map((col, idx) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={cn(
                      "h-11 bg-surface-muted px-4 text-xs font-medium text-ink-soft whitespace-nowrap",
                      idx === 0 && "rounded-l-full",
                      idx === columns.length - 1 && "rounded-r-full",
                      col.align === "center" && "text-center",
                      col.align === "right" && "text-right",
                      col.widthClass,
                    )}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr
                  key={getRowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn("transition-colors hover:bg-surface-hover", onRowClick && "cursor-pointer")}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        "border-b border-line/60 px-4 py-3.5 text-sm text-ink align-middle",
                        col.align === "center" && "text-center",
                        col.align === "right" && "text-right",
                      )}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {paginate && (
        <PaginationControls
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalItems={pagination.totalItems}
          totalPages={pagination.totalPages}
          startItem={pagination.startItem}
          endItem={pagination.endItem}
          pageSizeOptions={pageSizeOptions}
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
        />
      )}
    </div>
  );
}
