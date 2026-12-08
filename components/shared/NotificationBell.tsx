"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { APP_ROUTES } from "@/constants";
import { useDismiss, useNotificationsQuery, useOperationsSuiteMutations } from "@/hooks";
import { cn, filterNotificationsForInbox, formatIstDateTime, resolveNotificationHref } from "@/lib";
import { useSessionStore } from "@/stores";
import { Icon, Tooltip } from "@/components/ui";

export function NotificationBell({ portalOnly = false }: { portalOnly?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const { user } = useSessionStore();
  const { data: notifications = [] } = useNotificationsQuery();
  const { markNotificationRead, markAllNotificationsRead, clearAllNotifications } = useOperationsSuiteMutations();

  useDismiss(rootRef, open, () => setOpen(false));

  const visible = useMemo(
    () => filterNotificationsForInbox(notifications, user, { portalOnly }),
    [notifications, user, portalOnly],
  );

  const unreadCount = useMemo(() => visible.filter((n) => !n.read).length, [visible]);

  const handleOpenNotification = (id: string, read: boolean, href: string) => {
    if (!read) {
      markNotificationRead.mutate(id);
    }
    setOpen(false);
    router.push(href);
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
          <div className="flex items-center justify-between gap-2 border-b border-line pb-2.5 px-1">
            <span className="text-sm font-medium text-ink">Notifications</span>
            <div className="flex items-center gap-2.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={markAllNotificationsRead.isPending}
                  onClick={() => markAllNotificationsRead.mutate()}
                  className="text-xs font-medium text-forest hover:underline disabled:opacity-50"
                >
                  Mark all read
                </button>
              )}
              {visible.length > 0 && (
                <button
                  type="button"
                  disabled={clearAllNotifications.isPending}
                  onClick={() => clearAllNotifications.mutate("all")}
                  className={cn(
                    "text-xs font-medium transition-colors disabled:opacity-50",
                    unreadCount === 0
                      ? "rounded-full bg-lime/80 px-2.5 py-0.5 text-ink hover:bg-lime"
                      : "text-muted hover:text-ink hover:underline",
                  )}
                >
                  Clear all
                </button>
              )}
            </div>
          </div>
          <div className="scrollbar-thin overscroll-contain mt-2 max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {visible.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted">You are all caught up.</p>
            ) : (
              visible.slice(0, 6).map((item) => {
                const href = resolveNotificationHref(item, user?.role);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenNotification(item.id, item.read, href)}
                    className={cn(
                      "w-full text-left rounded-[14px] border p-3 transition-colors hover:border-lime-ring/80",
                      item.read ? "border-transparent bg-canvas/50" : "border-lime-ring/50 bg-lime-tint/45",
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      {!item.read && <span className="size-1.5 rounded-full bg-forest shrink-0" />}
                      <p className="text-xs font-medium text-ink truncate">{item.title}</p>
                    </div>
                    <p className="mt-0.5 text-xs text-muted line-clamp-2">{item.message}</p>
                    <p className="mt-1 text-[11px] text-subtle tabular-metrics">{formatIstDateTime(item.createdAt)}</p>
                  </button>
                );
              })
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
