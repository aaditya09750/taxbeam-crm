"use client";

import type { ReactNode } from "react";
import { Icon } from "../Icon";

interface FilterBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  onReset?: () => void;
  quickTabs?: ReactNode;
  filters?: ReactNode;
}

export function FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search by name, company, email, phone...",
  onReset,
  quickTabs,
  filters,
}: FilterBarProps) {
  return (
    <section className="rounded-[24px] border border-line bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-3.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-full bg-surface-muted text-forest">
            <Icon name="sliders-horizontal" size={15} />
          </span>
          <h2 className="text-sm font-medium text-ink">Filters &amp; Search</h2>
        </div>

        <div className="flex items-center gap-2">
          {quickTabs && <div className="min-w-0 flex-1">{quickTabs}</div>}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="min-h-9 shrink-0 rounded-full border border-line-strong px-3.5 text-xs font-medium text-ink-soft hover:border-lime-ring hover:bg-surface-muted"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      <div className="flex h-12 items-center gap-3 rounded-full border border-line-strong bg-surface-muted/70 px-4 focus-within:border-lime-ring focus-within:bg-surface focus-within:shadow-[var(--shadow-lime)] transition-all">
        <Icon name="search" size={17} className="text-muted" />
        <input
          type="search"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="h-full w-full min-w-0 bg-transparent text-sm text-ink placeholder:text-subtle focus:outline-none"
        />
        <span className="hidden xl:grid size-6 shrink-0 place-items-center rounded-md bg-surface text-xs font-medium text-muted border border-line">
          /
        </span>
      </div>

      {filters && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">{filters}</div>
      )}
    </section>
  );
}
