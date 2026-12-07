"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib";
import { useDialerStore, useUiStore } from "@/stores";
import { CallNotesModal } from "@/components/shared";
import { Icon } from "@/components/ui";
import { Container } from "../Container";
import { ActiveCallFloatingBar } from "./ActiveCallFloatingBar";
import { CrmSidebar } from "./CrmSidebar";
import { CrmTopbar } from "./CrmTopbar";

export function CrmShell({ children }: { children: ReactNode }) {
  const { mobileMenuOpen, setMobileMenuOpen } = useUiStore();
  const { activeCall } = useDialerStore();

  return (
    <div className="flex min-h-screen w-full bg-canvas text-ink">
      {/* Desktop persistent collapsible sidebar (lg+) */}
      <div className="hidden lg:block lg:sticky lg:top-0 lg:h-screen lg:shrink-0">
        <CrmSidebar />
      </div>

      {/* Off-canvas drawer sidebar (<lg: mobile & tablet) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-ink/35 backdrop-blur-xs lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="relative flex h-full">
            <CrmSidebar mobile onNavigate={() => setMobileMenuOpen(false)} />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="ml-2 mt-3 grid size-10 place-items-center rounded-full bg-surface text-ink shadow-md"
            >
              <Icon name="close" size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        <CrmTopbar />
        <main className={cn("flex-1 py-4 sm:py-5 lg:py-6", activeCall && "pb-24 sm:pb-24")}>
          <Container>{children}</Container>
        </main>
      </div>

      <ActiveCallFloatingBar />
      <CallNotesModal />
    </div>
  );
}
