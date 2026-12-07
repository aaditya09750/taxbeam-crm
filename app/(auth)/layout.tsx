import type { ReactNode } from "react";
import { AuthBrandPanel } from "@/components/auth";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] w-full bg-surface grid grid-cols-1 lg:grid-cols-2">
      <AuthBrandPanel />
      <main className="flex w-full flex-col justify-center bg-surface px-5 py-8 sm:px-10 md:px-14 lg:px-16 xl:px-24">
        {children}
      </main>
    </div>
  );
}
