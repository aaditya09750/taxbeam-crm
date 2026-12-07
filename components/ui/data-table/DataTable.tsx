"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib";
import { EmptyState } from "../EmptyState";
import type { IconName } from "../Icon";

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
}: DataTableProps<T>) {
  if (data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} icon={emptyIcon} action={emptyAction} />;
  }

  return (
    <>
      <div className="space-y-3 md:hidden">
        {data.map((row) => (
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
              {data.map((row) => (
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
    </>
  );
}
