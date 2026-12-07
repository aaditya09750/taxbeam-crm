import Link from "next/link";
import { APP_ROUTES } from "@/constants";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas p-6 text-center">
      <div className="max-w-md rounded-[26px] border border-line bg-surface p-7 shadow-[var(--shadow-card)] space-y-4">
        <span className="inline-flex rounded-full bg-lime-tint px-3 py-1 text-xs font-medium text-forest border border-lime-ring/50">
          404
        </span>
        <h1 className="text-xl font-medium text-ink">Page not found</h1>
        <p className="text-xs sm:text-sm text-muted">The requested CRM or Portal screen does not exist.</p>
        <Link
          href={APP_ROUTES.LOGIN}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-lime-ring/40 bg-lime px-6 text-sm font-medium text-ink transition-colors hover:bg-lime-hover"
        >
          Back to Tax Beam
        </Link>
      </div>
    </div>
  );
}
