import type { ReactNode } from "react";
import { CrmShell } from "@/components/layout";

export default function CrmWorkspaceLayout({ children }: { children: ReactNode }) {
  return <CrmShell>{children}</CrmShell>;
}
