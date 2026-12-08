"use client";

import Link from "next/link";
import { APP_ROUTES, ROLE_LABELS } from "@/constants";
import { useAuth, useCallsQuery, useFollowUpsQuery, useTasksQuery } from "@/hooks";
import { isApiDataMode } from "@/lib";
import { useUiStore } from "@/stores";
import { TaxBeamLogo } from "@/components/icons";
import { NotificationBell } from "@/components/shared";
import { Avatar, Button, Icon, Tooltip } from "@/components/ui";

export function CrmTopbar() {
  const { user, quickSwitchRole, logout } = useAuth();
  const { setMobileMenuOpen } = useUiStore();
  const { data: tasks = [] } = useTasksQuery();
  const { data: followUps = [] } = useFollowUpsQuery();
  const { data: calls = [] } = useCallsQuery();

  const pendingTasks = tasks.filter((t) => t.status !== "COMPLETED").length;
  const overdueFollowUps = followUps.filter((f) => f.status === "OVERDUE").length;
  const missedCalls = calls.filter((c) => c.status === "MISSED").length;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur-sm sm:px-5 lg:px-6">
      {/* Left: Hamburger (<lg) + Quick CRM Mode/Action Pills */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open menu"
          className="grid size-10 place-items-center rounded-full bg-surface-muted text-ink hover:bg-lime lg:hidden"
        >
          <Icon name="menu" size={18} />
        </button>

        <Link href={APP_ROUTES.DASHBOARD} className="lg:hidden">
          <TaxBeamLogo compact />
        </Link>

        <div className="hidden md:flex items-center gap-1.5">
          <span className="inline-flex h-9 items-center gap-2 rounded-full border border-lime-ring/50 bg-lime-tint px-3.5 text-xs font-medium text-ink">
            <span className="size-2 rounded-full bg-lime border border-forest/30" />
            <span>{user ? ROLE_LABELS[user.role] : "CRM Workspace"}</span>
          </span>

          <Link
            href={APP_ROUTES.LEADS_CREATE}
            className="hidden lg:inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 text-xs font-medium text-ink-soft hover:border-lime-ring hover:bg-surface-muted"
          >
            <Icon name="plus" size={14} />
            <span>Add Lead</span>
          </Link>

          <Link
            href={APP_ROUTES.FOLLOW_UPS}
            className="hidden lg:inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 text-xs font-medium text-ink-soft hover:border-lime-ring hover:bg-surface-muted"
          >
            <Icon name="calendar-clock" size={14} />
            <span>Follow-ups</span>
          </Link>

          <Link
            href={APP_ROUTES.REPORTS}
            className="hidden xl:inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 text-xs font-medium text-ink-soft hover:border-lime-ring hover:bg-surface-muted"
          >
            <Icon name="bar-chart" size={14} />
            <span>Analytics</span>
          </Link>

          <Link
            href={APP_ROUTES.CALENDAR}
            className="hidden xl:inline-flex h-9 items-center gap-1.5 rounded-full border border-lime-ring/50 bg-lime-tint/70 px-3 text-xs font-medium text-forest hover:bg-lime"
          >
            <Icon name="calendar" size={14} />
            <span>Calendar</span>
          </Link>
        </div>
      </div>

      {/* Right: Unified LMS Alert Chips + Role Preview + Bell + Settings + Logout */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="hidden 2xl:flex items-center gap-1.5">
          <Tooltip content="Pending tasks" side="bottom">
            <Link
              href={APP_ROUTES.TASKS}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface-muted px-2.5 text-[11px] font-medium text-ink tabular-metrics hover:border-lime-ring"
            >
              <Icon name="check-square" size={13} className="text-forest" />
              <span>{pendingTasks}</span>
            </Link>
          </Tooltip>
          <Tooltip content="Overdue follow-ups" side="bottom">
            <Link
              href={APP_ROUTES.FOLLOW_UPS}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-coral/30 bg-coral-soft/70 px-2.5 text-[11px] font-medium text-danger tabular-metrics hover:border-danger/60"
            >
              <Icon name="calendar-clock" size={13} />
              <span>{overdueFollowUps}</span>
            </Link>
          </Tooltip>
          <Tooltip content="Missed calls requiring callback" side="bottom">
            <Link
              href={APP_ROUTES.CALLS}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-coral/30 bg-coral-soft/70 px-2.5 text-[11px] font-medium text-danger tabular-metrics hover:border-danger/60"
            >
              <Icon name="phone-missed" size={13} />
              <span>{missedCalls}</span>
            </Link>
          </Tooltip>
        </div>

        {!isApiDataMode && (
          <div className="hidden xl:flex items-center gap-1 rounded-full border border-line bg-surface-muted p-1">
            {(["SUPER_ADMIN", "SALES_EXECUTIVE", "CUSTOMER"] as const).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => quickSwitchRole(role)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  user?.role === role ? "bg-lime text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {role === "SUPER_ADMIN" ? "Admin" : role === "SALES_EXECUTIVE" ? "Exec" : "Portal"}
              </button>
            ))}
          </div>
        )}

        <Link href={APP_ROUTES.LEADS_CREATE} className="sm:hidden">
          <Button size="sm" variant="lime">
            <Icon name="plus" size={14} />
            <span>Lead</span>
          </Button>
        </Link>

        <NotificationBell />

        {user?.role === "SUPER_ADMIN" && (
          <Tooltip content="Workspace settings" side="bottom">
            <Link
              href={APP_ROUTES.SETTINGS}
              aria-label="Settings"
              className="hidden sm:grid size-10 place-items-center rounded-full border border-line-strong bg-surface text-ink-soft hover:border-lime-ring hover:bg-surface-muted"
            >
              <Icon name="settings" size={17} />
            </Link>
          </Tooltip>
        )}

        <Avatar name={user?.name ?? "Tax Beam"} size="sm" />

        <Tooltip content="Sign out" side="bottom">
          <button
            type="button"
            onClick={logout}
            aria-label="Sign out"
            className="grid size-10 place-items-center rounded-full border border-line-strong bg-surface text-ink-soft hover:border-danger/40 hover:bg-danger-soft hover:text-danger"
          >
            <Icon name="logout" size={16} />
          </button>
        </Tooltip>
      </div>
    </header>
  );
}
