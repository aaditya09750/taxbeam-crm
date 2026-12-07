import { redirect } from "next/navigation";
import { APP_ROUTES } from "@/constants";

/**
 * Root URL opens directly on Branded Login (Phase 1 has no marketing landing page).
 * Once Stage-2 NextAuth server session is active, valid sessions redirect to /dashboard or /portal.
 */
export default function RootEntryPage() {
  redirect(APP_ROUTES.LOGIN);
}
