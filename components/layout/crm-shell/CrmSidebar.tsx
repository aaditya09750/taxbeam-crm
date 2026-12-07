"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CRM_NAV_ITEMS, ROLE_LABELS } from "@/constants";
import { useFollowUpsQuery, useTasksQuery } from "@/hooks";
import { cn } from "@/lib";
import { useSessionStore, useUiStore } from "@/stores";
import { TaxBeamLogo } from "@/components/icons";
import { Avatar, Icon } from "@/components/ui";

const GROUPS: ("CORE" | "MANAGEMENT" | "WORKSPACE")[] = ["CORE", "MANAGEMENT", "WORKSPACE"];

export function CrmSidebar({ mobile = false, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user } = useSessionStore();
  const { sidebarCollapsed, toggleSidebarCollapsed } = useUiStore();
  const { data: tasks = [] } = useTasksQuery();
  const { data: followUps = [] } = useFollowUpsQuery();

  const collapsed = !mobile && sidebarCollapsed;
  const role = user?.role ?? "SUPER_ADMIN";

  const badges = {
    pendingTasks: tasks.filter((t) => t.status !== "COMPLETED").length,
    overdueFollowUps: followUps.filter((f) => f.status === "OVERDUE").length,
    unreadNotifications: 0,
  };

  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-line bg-surface transition-all duration-200",
        mobile ? "w-72" : collapsed ? "w-20" : "w-64",
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-line px-4">
        <Link href="/dashboard" onClick={onNavigate}>
          <TaxBeamLogo compact={collapsed} />
        </Link>
        {!mobile && (
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="grid size-8 place-items-center rounded-full bg-surface-muted text-ink-soft hover:bg-lime hover:text-ink"
          >
            <Icon name={collapsed ? "chevron-right" : "chevron-left"} size={15} />
          </button>
        )}
      </div>

      <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {GROUPS.map((group) => {
          const items = CRM_NAV_ITEMS.filter((item) => item.group === group && item.roles.includes(role));
          if (items.length === 0) return null;

          return (
            <div key={group}>
              {!collapsed && (
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-subtle">{group}</p>
              )}
              <div className="space-y-1">
                {items.map((item) => {
                  const active =
                    item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
                  const count = item.badgeKey ? badges[item.badgeKey] : 0;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "flex min-h-11 items-center justify-between gap-2.5 rounded-full px-3.5 text-sm transition-all",
                        active
                          ? "border border-forest/15 bg-lime-tint font-medium text-ink shadow-xs"
                          : "border border-transparent text-ink-soft hover:bg-surface-muted hover:text-ink",
                        collapsed && "justify-center px-0",
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {active && !collapsed && (
                          <span className="size-2 shrink-0 rounded-full bg-lime border border-forest/30" />
                        )}
                        <Icon name={item.icon} size={17} className={active ? "text-forest" : "text-muted"} />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </span>
                      {!collapsed && count > 0 && (
                        <span className="rounded-full bg-surface border border-line px-2 py-0.5 text-[11px] font-medium text-ink tabular-metrics">
                          {count}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-line p-3">
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-2xl bg-canvas/80 p-2.5",
            collapsed && "justify-center p-1.5",
          )}
        >
          <Avatar name={user?.name ?? "Tax Beam"} size="sm" />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-ink">{user?.name ?? "Guest User"}</p>
              <p className="truncate text-[11px] text-muted">{ROLE_LABELS[role]}</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
