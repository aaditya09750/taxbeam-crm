import { APP_ROUTES } from "@/constants";
import type { AppNotification, UserRole } from "@/types";

export interface NotificationViewer {
  id: string;
  role: UserRole;
}

/**
 * Filters notifications visible in the workspace bell/sidebar for the active viewer without cross-user leakage.
 */
export function filterNotificationsForInbox(
  items: AppNotification[],
  viewer: NotificationViewer | null | undefined,
  options?: { portalOnly?: boolean },
): AppNotification[] {
  if (options?.portalOnly) {
    return items.filter(
      (item) =>
        item.recipientRole === "CUSTOMER" &&
        (!viewer?.id || !item.recipientUserId || item.recipientUserId === viewer.id),
    );
  }
  if (!viewer) {
    return items.filter((item) => item.recipientRole !== "CUSTOMER");
  }
  if (viewer.role === "SUPER_ADMIN") {
    return items.filter((item) => item.recipientRole !== "CUSTOMER");
  }
  return items.filter(
    (item) => item.recipientUserId === viewer.id || (!item.recipientUserId && item.recipientRole === viewer.role),
  );
}

/**
 * Resolves the target route for clicking a CRM or portal notification item.
 */
export function resolveNotificationHref(item: AppNotification, role?: UserRole | null): string {
  if (role === "CUSTOMER" || item.recipientRole === "CUSTOMER") {
    return APP_ROUTES.PORTAL_NOTIFICATIONS;
  }
  if (item.entityType === "LEAD" && item.entityId) {
    return `${APP_ROUTES.LEADS}/${item.entityId}`;
  }
  if (item.entityType === "CUSTOMER") {
    return APP_ROUTES.CUSTOMERS;
  }
  if (item.category === "TASK_DUE") {
    return APP_ROUTES.TASKS;
  }
  if (item.category === "FOLLOW_UP") {
    return APP_ROUTES.FOLLOW_UPS;
  }
  return APP_ROUTES.NOTIFICATIONS;
}
