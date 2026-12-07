## Description

<!-- Describe what this PR adds, fixes, or refactors, referencing the applicable TaxBEAM CRM SOW section or module. -->

### Module / Route Scope

- [ ] Auth / RBAC (`/login`, `/forgot-password`, `proxy.ts`)
- [ ] Core CRM (`/dashboard`, `/leads`, `/pipeline`, `/customers`)
- [ ] Operations (`/calls`, `/tasks`, `/follow-ups`, `/notifications`, `/reports`, `/settings`)
- [ ] Client Portal (`/portal`, `/portal/profile`, `/portal/notifications`)
- [ ] Documentation / Governance (`docs/`, `.agents/`, root `.md`)

---

## Architecture & UI Checklist

- [ ] Adheres to the 7-layer architecture (`types/`, `constants/`, `data/mock/`, `lib/`, `services/`, `hooks/`, `components/`, `app/`).
- [ ] Strictly typed with Zero `any` (`@typescript-eslint/no-explicit-any: "error"`).
- [ ] Reuses official `@/components/ui` (`Button`, `Select`, `DataTable`, `FilterBar`, `Modal`, `Drawer`, `KpiCard`, `StatusBadge`) & `@/components/shared` blocks.
- [ ] Uses TaxBEAM Light Green design tokens from `app/globals.css` (zero dark charcoal, zero legacy blue, zero Unicode emojis in UI).
- [ ] Verified mobile-first responsiveness across `<640px`, `sm`, `md`, `lg`, and `xl` with zero horizontal overflow.

---

## Verification Evidence

- [ ] `pnpm run format:check` passes with 0 formatting issues.
- [ ] `pnpm run verify` (`eslint .`, `tsc --noEmit`, `next build`) passes cleanly with 0 errors.
