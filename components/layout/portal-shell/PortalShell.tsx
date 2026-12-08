"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_ROUTES, PORTAL_NAV_ITEMS } from "@/constants";
import { useAuth, useBrandingQuery } from "@/hooks";
import { cn, isApiDataMode } from "@/lib";
import { TaxBeamLogo } from "@/components/icons";
import { NotificationBell } from "@/components/shared";
import { Avatar, Icon } from "@/components/ui";
import { Container } from "../Container";

export function PortalShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, quickSwitchRole, logout } = useAuth();
  const { data: branding } = useBrandingQuery();

  return (
    <div className="min-h-screen w-full bg-canvas text-ink flex flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-sm">
        <Container className="flex h-16 items-center justify-between gap-3">
          <Link href={APP_ROUTES.PORTAL}>
            <TaxBeamLogo
              brandName={branding?.companyName}
              brandSubtitle={branding?.portalSubtitle || "Client Portal"}
            />
          </Link>

          <nav className="hidden md:flex items-center gap-1.5">
            {PORTAL_NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-all",
                    active
                      ? "border-forest/15 bg-lime-tint text-ink"
                      : "border-transparent text-muted hover:bg-surface-muted hover:text-ink",
                  )}
                >
                  {active && <span className="size-2 rounded-full bg-lime border border-forest/30" />}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {!isApiDataMode && (
              <button
                type="button"
                onClick={() => quickSwitchRole("SUPER_ADMIN")}
                className="hidden sm:inline-flex h-9 items-center rounded-full border border-line-strong px-3 text-xs font-medium text-forest hover:bg-lime-tint"
              >
                Switch to CRM View
              </button>
            )}
            <NotificationBell portalOnly />
            <Avatar name={user?.name ?? "Client"} size="sm" />
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              className="grid size-10 place-items-center rounded-full border border-line-strong bg-surface text-ink-soft hover:bg-danger-soft hover:text-danger"
            >
              <Icon name="logout" size={16} />
            </button>
          </div>
        </Container>
      </header>

      {/* Mobile horizontal nav pill strip (<md) */}
      <div className="border-b border-line bg-surface px-3 py-2 md:hidden">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {PORTAL_NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium",
                  active ? "border-forest/20 bg-lime-tint text-ink" : "border-line bg-canvas text-muted",
                )}
              >
                {active && <span className="size-1.5 rounded-full bg-lime" />}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <main className="flex-1 py-5 sm:py-7">
        <Container className="max-w-5xl">{children}</Container>
      </main>
    </div>
  );
}
