"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { useDismiss, useNotificationsQuery, useOperationsSuiteMutations } from "@/hooks";
import { cn, formatIstDateTime } from "@/lib";
import { useSessionStore } from "@/stores";
import { Icon, Tooltip } from "@/components/ui";

export function NotificationBell({ portalOnly = false }: { portalOnly?: boolean }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const { user } = useSessionStore();
  const { data: notifications = [] } = useNotificationsQuery();
  const { markAllNotificationsRead } = useOperationsSuiteMutations();

  useDismiss(rootRef, open, () => setOpen(false));

  const visible = notifications.filter((item) => {
    if (portalOnly) return item.recipientRole === "CUSTOMER";
    if (!user) return item.recipientRole !== "CUSTOMER";
    if (user.role === "SUPER_ADMIN") return item.recipientRole !== "CUSTOMER";
    return item.recipientRole === user.role;
  });

  const unreadCount = visible.filter((n) => !n.read).length;

  const markAllRead = () => {
    markAllNotificationsRead.mutate();
  };

  return (
    <div ref={rootRef} className="relative">
      <Tooltip content="Notifications" side="bottom" disabled={open}>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Open notifications"
          className={cn(
            "relative grid size-10 sm:size-11 place-items-center rounded-full border border-line-strong bg-surface text-ink-soft transition-colors hover:border-lime-ring hover:bg-surface-muted",
            open && "border-lime-ring bg-lime-tint text-forest",
          )}
        >
          <Icon name="bell" size={18} />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid min-w-5 h-5 place-items-center rounded-full bg-lime px-1 text-[10px] font-semibold text-ink border border-forest/20 tabular-metrics">
              {unreadCount}
            </span>
          )}
        </button>
      </Tooltip>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[calc(100vw-1.5rem)] max-w-sm overflow-hidden rounded-[22px] border border-line-strong bg-surface p-3 shadow-[var(--shadow-float)]">
          <div className="flex items-center justify-between border-b border-line pb-2.5 px-1">
            <span className="text-sm font-medium text-ink">Notifications</span>
            {unreadCount > 0 && (
              <button type="button" onClick={markAllRead} className="text-xs font-medium text-forest hover:underline">
                Mark all read
              </button>
            )}
          </div>
          <div className="scrollbar-thin overscroll-contain mt-2 max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {visible.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted">You are all caught up.</p>
            ) : (
              visible.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    "rounded-[14px] border p-3 transition-colors",
                    item.read ? "border-transparent bg-canvas/50" : "border-lime-ring/50 bg-lime-tint/45",
                  )}
                >
                  <p className="text-xs font-medium text-ink">{item.title}</p>
                  <p className="mt-0.5 text-xs text-muted line-clamp-2">{item.message}</p>
                  <p className="mt-1 text-[11px] text-subtle tabular-metrics">{formatIstDateTime(item.createdAt)}</p>
                </div>
              ))
            )}
          </div>
          <Link
            href={portalOnly ? APP_ROUTES.PORTAL_NOTIFICATIONS : APP_ROUTES.NOTIFICATIONS}
            onClick={() => setOpen(false)}
            className="mt-2 flex min-h-10 items-center justify-center rounded-full bg-surface-muted text-xs font-medium text-ink hover:bg-lime"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
