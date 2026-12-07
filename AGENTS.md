### TAXBEAM CRM — AUTONOMOUS AGENT CHARTER & MODULE ROUTING MATRIX

![Agents Spec](https://img.shields.io/badge/Agents_Spec-SOW_Phase_1-1B3B2B?style=for-the-badge&logo=openai&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16.5.0-000000?style=for-the-badge&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Theme](https://img.shields.io/badge/Theme-TaxBEAM_Light_Green-D2EE39?style=for-the-badge&logo=sketch&logoColor=15180B)

Authoritative engineering charter governing module scaffolding, UI primitive reuse, 7-layer placement, mobile-first responsiveness, and verification gates for **Tax Beam CRM**.

---

## 1. Module Routing Matrix (Phase 1 SOW Mapping)

When building, extending, or refactoring any Tax Beam CRM module, resolve paths deterministically from this matrix:

| SOW Sec             | Module Name                                | Route Entry (`app/`)                         | Component Directory / File                                         | Types & Validation                                      |
| :------------------ | :----------------------------------------- | :------------------------------------------- | :----------------------------------------------------------------- | :------------------------------------------------------ |
| **Sec 4**           | **Branded Auth & Login**                   | `app/(auth)/login/page.tsx`                  | `components/auth/` (`AuthBrandPanel`, `LoginForm`)                 | `types/auth.ts`, `lib/validations/auth.ts`              |
| **Sec 2.7**         | **CRM Dashboard**                          | `app/(crm)/dashboard/page.tsx`               | `components/modules/dashboard/` + `DashboardContent.tsx`           | `types/modules/reports.ts`                              |
| **Sec 2.1**         | **Lead Management**                        | `app/(crm)/dashboard/leads/page.tsx`         | `components/modules/leads/` + `LeadsContent.tsx`                   | `types/modules/leads.ts`, `lib/validations/leads.ts`    |
| **Sec 2.6**         | **Sales Pipeline**                         | `app/(crm)/dashboard/pipeline/page.tsx`      | `PipelineContent.tsx` + `components/shared/`                       | `types/modules/pipeline.ts`                             |
| **Sec 2.1**         | **Customers**                              | `app/(crm)/dashboard/customers/page.tsx`     | `CustomersContent.tsx` + `components/shared/`                      | `types/modules/customers.ts`                            |
| **Sec 2.2/2.3**     | **Calls & Zoom / RingCentral**             | `app/(crm)/dashboard/calls/page.tsx`         | `CallsContent.tsx` + `shared/ClickToCallButton` + `CallNotesModal` | `types/modules/calls.ts`, `lib/validations/crm.ts`      |
| **Sec 2.4**         | **Task Management**                        | `app/(crm)/dashboard/tasks/page.tsx`         | `TasksContent.tsx` + `shared/CreateTaskModal`                      | `types/modules/tasks.ts`, `lib/validations/crm.ts`      |
| **Sec 2.5**         | **Follow-Ups & Callbacks**                 | `app/(crm)/dashboard/follow-ups/page.tsx`    | `FollowUpsContent.tsx` + `shared/ScheduleFollowUpModal`            | `types/modules/follow-ups.ts`, `lib/validations/crm.ts` |
| **Sec 2.5/2.6**     | **Notifications**                          | `app/(crm)/dashboard/notifications/page.tsx` | `NotificationsContent.tsx` + `shared/NotificationBell`             | `types/modules/notifications.ts`                        |
| **Sec 2.7**         | **Executive Reports**                      | `app/(crm)/dashboard/reports/page.tsx`       | `ReportsContent.tsx`                                               | `types/modules/reports.ts`                              |
| **Sec 3.1/2.3/2.6** | **Settings (Users, Stages, Calling, PWA)** | `app/(crm)/dashboard/settings/page.tsx`      | `SettingsContent.tsx`                                              | `types/rbac.ts`, `types/modules/settings.ts`            |
| **Sec 3.3**         | **Customer Portal**                        | `app/(portal)/portal/*`                      | `PortalShell.tsx` (`components/layout/portal-shell/`)              | `types/modules/portal.ts`                               |

---

## 2. Autonomous Execution Protocol

```mermaid
flowchart TD
    Prompt["Task Request"] --> Matrix["1. Resolve Route & Layer Paths"]
    Matrix --> Docs["2. Read docs/TaxBEAM-PRD.md & .agents/rules/*"]
    Docs --> Types["3. Verify types/ & lib/validations/*"]
    Types --> HooksSvc["4. Wire services/client + hooks/data"]
    HooksSvc --> UiReuse["5. Build UI using @/components/ui & @/components/shared"]
    UiReuse --> MobileFirst["6. Verify Mobile-First (<sm -> sm -> md -> lg -> xl)"]
    MobileFirst --> Gate["7. Run pnpm run format && pnpm run verify"]
```

---

## 3. Mandatory Reusable Component & Helper Inventory

> [!IMPORTANT]
> **BANNED:** Never write raw HTML `<select>`, bordered `<table>`, ad-hoc popups, raw inline `<svg>` icons inside modules, Unicode emojis in UI views, or monolithic files approaching the `1000`-line ESLint limit.

- **Core Primitives (`@/components/ui`):** `Button`, `Input`, `Textarea`, `Select`, `Switch`, `StatusBadge`, `KpiCard`, `Modal`, `Drawer`, `SegmentTabs`, `Avatar`, `EmptyState`, `SkeletonLoader` / `ModuleSkeleton`, `Icon`, `FormField`, `DataTable`, `FilterBar`.
- **Shared CRM Blocks (`@/components/shared`):** `ClickToCallButton`, `CallNotesModal`, `ScheduleFollowUpModal`, `CreateTaskModal`, `ActivityTimeline`, `NotificationBell`.
- **Shells (`@/components/layout`):** `Container`, `CrmShell`, `CrmSidebar`, `CrmTopbar`, `ActiveCallFloatingBar`, `PortalShell`.
- **Hooks & Stores (`@/hooks`, `@/stores`):** `useAuth`, `useDashboardQuery`, `useLeadsQuery`, `useStagesQuery`, `useCustomersQuery`, `useCallsQuery`, `useTasksQuery`, `useFollowUpsQuery`, `useNotificationsQuery`, `useUsersQuery`, `useCallingConnectionsQuery`, `useLeadMutations`, `useDebounce`, `useBodyScrollLock`, `useDismiss`, `useSessionStore`, `useDialerStore`, `useUiStore`.
- **Utilities (`@/lib`):** `cn`, `formatDuration`, `formatCurrencyInr`, `getInitials`, `formatIstDateTime`, `formatIstDate`, `isIsoOverdue`, `exportRowsToCsv`, `toast`.

---

## 4. Verification Quality Gate

Conclude every task by running:

```bash
pnpm run format && pnpm run verify
```

Confirm: `0` Prettier issues, `0` ESLint errors/warnings (`max-lines: 1000`, `no-explicit-any`), `0` TypeScript compilation errors, and clean Next.js `16.5.0` Turbopack build.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
