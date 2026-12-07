import type { ReactNode } from "react";
import { cn } from "@/lib";

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-[var(--container-max)] px-3 sm:px-5 lg:px-6 xl:px-8", className)}>
      {children}
    </div>
  );
}
