"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CRM_NAV_ITEMS, ROLE_LABELS } from "@/constants";
import { useBrandingQuery, useCallsQuery, useFollowUpsQuery, useNotificationsQuery, useTasksQuery } from "@/hooks";
import { cn } from "@/lib";
import { useSessionStore, useUiStore } from "@/stores";
import { TaxBeamLogo } from "@/components/icons";
import { Avatar, Icon, Tooltip } from "@/components/ui";

const GROUPS: ("CORE" | "MANAGEMENT" | "WORKSPACE")[] = ["CORE", "MANAGEMENT", "WORKSPACE"];

export function CrmSidebar({ mobile = false, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user } = useSessionStore();
  const { sidebarCollapsed, toggleSidebarCollapsed } = useUiStore();
  const { data: tasks = [] } = useTasksQuery();
  const { data: followUps = [] } = useFollowUpsQuery();
  const { data: calls = [] } = useCallsQuery();
  const { data: notifications = [] } = useNotificationsQuery();
  const { data: branding } = useBrandingQuery();

  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    leads: true,
    reports: pathname.startsWith("/dashboard/reports"),
    users: pathname.startsWith("/dashboard/users"),
  });

  const collapsed = !mobile && sidebarCollapsed;
  const role = user?.role ?? "SUPER_ADMIN";

  const badges = {
    pendingTasks: tasks.filter((t) => t.status !== "COMPLETED").length,
    overdueFollowUps: followUps.filter((f) => f.status === "OVERDUE").length,
    missedCalls: calls.filter((c) => c.status === "MISSED").length,
    unreadNotifications: notifications.filter((n) => !n.read && (n.recipientRole === role || role === "SUPER_ADMIN"))
      .length,
  };

  const toggleSubmenu = (id: string) => {
    setOpenMenus((prev) => ({ ...prev, [id]: !prev[id] }));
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
          <TaxBeamLogo compact={collapsed} brandName={branding?.companyName} />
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
                  const childHrefs = item.children?.filter((c) => c.roles.includes(role)) ?? [];
                  const hasChildren = childHrefs.length > 0 && !collapsed;
                  const anyChildActive = childHrefs.some((c) =>
                    c.href === "/dashboard/reports" ? pathname === c.href : pathname.startsWith(c.href),
                  );
                  const active =
                    item.href === "/dashboard"
                      ? pathname === "/dashboard"
                      : pathname.startsWith(item.href) || anyChildActive;
                  const count = item.badgeKey ? badges[item.badgeKey] : 0;
                  const expanded = openMenus[item.id] ?? anyChildActive;

                  if (hasChildren) {
                    return (
                      <div key={item.id} className="space-y-1">
                        <button
                          type="button"
                          onClick={() => toggleSubmenu(item.id)}
                          aria-expanded={expanded}
                          className={cn(
                            "flex w-full min-h-11 items-center justify-between gap-2.5 rounded-full px-3.5 text-sm transition-all",
                            active
                              ? "border border-forest/15 bg-lime-tint font-medium text-ink shadow-xs"
                              : "border border-transparent text-ink-soft hover:bg-surface-muted hover:text-ink",
                          )}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            {active && (
                              <span className="size-2 shrink-0 rounded-full bg-lime border border-forest/30" />
                            )}
                            <Icon name={item.icon} size={17} className={active ? "text-forest" : "text-muted"} />
                            <span className="truncate">{item.label}</span>
                          </span>
                          <Icon
                            name="chevron-down"
                            size={14}
                            className={cn("text-muted transition-transform", expanded && "rotate-180 text-ink")}
                          />
                        </button>

                        {expanded && (
                          <div className="ml-4 space-y-0.5 border-l border-line pl-3">
                            {childHrefs.map((sub) => {
                              const subActive =
                                sub.href === "/dashboard/leads" ||
                                sub.href === "/dashboard/reports" ||
                                sub.href === "/dashboard/users"
                                  ? pathname === sub.href
                                  : pathname.startsWith(sub.href);
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={onNavigate}
                                  className={cn(
                                    "flex min-h-9 items-center gap-2 rounded-full px-3 text-xs transition-colors",
                                    subActive
                                      ? "bg-lime-tint/80 font-medium text-ink border border-lime-ring/50"
                                      : "text-muted hover:bg-surface-muted hover:text-ink",
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "size-1.5 shrink-0 rounded-full",
                                      subActive ? "bg-olive-stroke" : "bg-line-strong",
                                    )}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <Tooltip
                      key={item.href}
                      content={item.label}
                      side="right"
                      disabled={!collapsed}
                      className="w-full"
                    >
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-label={collapsed ? item.label : undefined}
                        className={cn(
                          "flex w-full min-h-11 items-center justify-between gap-2.5 rounded-full px-3.5 text-sm transition-all",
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
                    </Tooltip>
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
