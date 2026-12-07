import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen w-full bg-canvas p-3 sm:p-6 lg:p-8 flex items-center justify-center">
      <div className="w-full max-w-6xl">{children}</div>
    </div>
  );
}
