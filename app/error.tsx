"use client";

import { Button } from "@/components/ui";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas p-6 text-center">
      <div className="max-w-md rounded-[26px] border border-line bg-surface p-7 shadow-[var(--shadow-card)] space-y-4">
        <h1 className="text-xl font-medium text-ink">Something went wrong</h1>
        <p className="text-xs sm:text-sm text-muted">An unexpected view error occurred. You can retry cleanly below.</p>
        <Button variant="lime" onClick={reset}>
          Try Again
        </Button>
      </div>
    </div>
  );
}
