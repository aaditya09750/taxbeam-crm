import type { ReactNode } from "react";
import { PortalShell } from "@/components/layout";

export default function CustomerPortalLayout({ children }: { children: ReactNode }) {
  return <PortalShell>{children}</PortalShell>;
}
