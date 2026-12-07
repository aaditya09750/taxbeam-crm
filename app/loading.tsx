import { ModuleSkeleton } from "@/components/ui";

export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-canvas p-4 sm:p-6">
      <div className="mx-auto max-w-[1440px]">
        <ModuleSkeleton />
      </div>
    </div>
  );
}
