import { cn } from "@/lib";

export function SkeletonLoader({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-[18px] bg-surface-strong/75", className)} aria-hidden="true" />;
}

export function ModuleSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SkeletonLoader className="h-9 w-52 rounded-full" />
        <SkeletonLoader className="h-11 w-full sm:w-44 rounded-full" />
      </div>
      <SkeletonLoader className="h-28 w-full rounded-[24px]" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        <SkeletonLoader className="h-24 rounded-[22px]" />
        <SkeletonLoader className="h-24 rounded-[22px]" />
        <SkeletonLoader className="h-24 rounded-[22px]" />
        <SkeletonLoader className="h-24 rounded-[22px]" />
      </div>
      <SkeletonLoader className="h-64 w-full rounded-[24px]" />
    </div>
  );
}
