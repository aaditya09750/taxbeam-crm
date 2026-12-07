### TAXBEAM CRM — CENTRALIZED SALES, CALLING & CUSTOMER PORTAL PLATFORM

![Client](https://img.shields.io/badge/Client-TAX_BEAM_Phase_1-1B3B2B?style=for-the-badge&logo=blueprint&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16.5.0-000000?style=for-the-badge&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.5-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Design System](https://img.shields.io/badge/Theme-TaxBEAM_Light_Green-D2EE39?style=for-the-badge&logo=sketch&logoColor=15180B)
![PWA](https://img.shields.io/badge/PWA-Installable_Web_App-15803D?style=for-the-badge&logo=pwa&logoColor=white)
![Responsive](https://img.shields.io/badge/Responsive-Mobile_First-000000?style=for-the-badge&logo=css3&logoColor=white)

A modern, high-performance, mobile-first **CRM & Sales Management Platform** built for **TAX BEAM** using **Next.js 16.5 (App Router + Turbopack)**, **React 19.3**, **TypeScript 6**, and **Tailwind CSS v4**. Designed around **Astra-IQ's 7-layer modular architecture**, **Unified LMS's proven CRM layout workflow**, and a crisp **Light-Mode green design system** — unifying Lead Management, Zoom Phone & RingCentral Click-to-Call, Tasks, Follow-Ups, Configurable Pipeline Stages, Executive Dashboards, and a strictly privacy-isolated **Customer Portal** alongside an installable PWA.

**Client:** TAX BEAM (Phase 1 • `20–25 Days` Estimated Duration)  
**Service Provider:** InfoTechBrains CloudTech Private Limited ([https://infotechbrains.com](https://infotechbrains.com))

---

## Core Features

**Centralized Branded Entry & Installable PWA** — Custom domain deployment (`crm.taxbeam.com`) with Tax Beam logo, Light Green identity, and browser-installable **Progressive Web App** support (`app/manifest.ts` + `public/sw.js`). Opens straight at split-screen Login (`/login`) with zero unnecessary marketing landing pages.

**3-Role Access Matrix & Customer Privacy Wall** — Enforces dedicated views for **Super Administrator** (full platform, team & settings), **Sales Executive** (assigned leads/customers, click-to-call, tasks & follow-ups), and **Customer Portal** (isolated `/portal/*` workspace displaying strictly client-safe business details & service progress while locking out internal sales notes and call logs).

**Lead Management & Lead → Customer Conversion (`SOW 2.1`)** — Capture leads with tax service categories (`GST`, `Incorporation`, `ITR`, `Retainer`, `TDS`), source & priority tracking, 300ms debounced multi-filter search (`FilterBar`), unified chronological `ActivityTimeline` drawer, CSV exports, and clean Lead-to-Customer carry-over.

**Click-to-Call Dialer for Zoom Phone & RingCentral (`SOW 2.2 & 2.3`)** — Persistent `dialerStore` + `ActiveCallFloatingBar` allowing executives to trigger Click-to-Call from any lead, customer, pipeline card, or follow-up row, log call outcomes/remarks (`CallNotesModal`), and review synced provider logs & recording status.

**Configurable Sales Pipeline & Stage Progression (`SOW 2.6`)** — Responsive pipeline screen (stage pill tabs below `md`, horizontal multi-lane Kanban board at `md+`) backed by a Super Admin **Pipeline Stages Builder** (`SettingsContent.tsx`) for both internal `LEAD` sales stages and `CUSTOMER` portal milestones.

**Task & Follow-Up Management with Alert Queues (`SOW 2.4 & 2.5`)** — Polymorphic `CreateTaskModal` and `ScheduleFollowUpModal` supporting both Leads and Customers cleanly, overdue tracking cards, and unified in-app `NotificationBell` alerts.

**Executive & Sales Dashboards (`SOW 2.7`)** — Role-scoped KPI cards, pipeline distribution bars, weekly calling pulse charts (`Recharts`), and executive activity scorecards exportable cleanly to CSV.

**7-Layer Single-Responsibility Architecture (Zero Monoliths)** — Enforces ESLint `max-lines: 1000` guardrails, centralized `@/components/ui` & `@/components/shared` primitives, modular Zod validations (`lib/validations/*`), and clean Stage-1 `mockStorage` -> Stage-2 REST/Prisma service boundaries.

---

## Technology Stack

| Technology                | Version                | Purpose                                                                           |
| :------------------------ | :--------------------- | :-------------------------------------------------------------------------------- |
| **Next.js**               | `^16.5.0`              | App Router SSR, Server Components, Turbopack, native PWA `manifest.ts` & `proxy`  |
| **React & React DOM**     | `^19.3.1`              | Concurrent UI rendering & `<Suspense>` boundaries                                 |
| **TypeScript**            | `^6.0.3`               | Strict static typing (`no-explicit-any` enforced across all modules)              |
| **Tailwind CSS**          | `^4.3.5`               | `@tailwindcss/postcss` v4 CSS-first `@theme` tokens & mobile-first breakpoints    |
| **TanStack Query**        | `^5.108.6`             | Client data caching, invalidations, and mutation states                           |
| **React Hook Form + Zod** | `^7.93.0` / `^4.6.7`   | Schema-driven form controls via `@hookform/resolvers` (`^7.0.12`)                 |
| **Zustand**               | `^5.1.0`               | Lightweight client state (`sessionStore`, `dialerStore`, `uiStore`)               |
| **nuqs**                  | `^2.10.3`              | Type-safe URL query parameter state synchronization                               |
| **Recharts & Lucide**     | `^3.11.3` / `^1.88.0`  | Light-green dashboard charts & centralized SVG icon system                        |
| **Sonner**                | `^2.0.8`               | Accessible toast feedback aligned to Tax Beam card surfaces                       |
| **ESLint & Prettier**     | `^10.16.0` / `^3.10.2` | Flat config quality gate (`max-lines: 1000`) & deterministic Markdown/code format |
| **pnpm**                  | `12.5.1`               | Fast, deterministic package management (`Node >= 22.0.0`)                         |

---

## Quick Start

### Installation

```bash
# Enter the Tax Beam CRM workspace
cd TaxBEAM/taxbeam-crm

# Install pinned dependencies
pnpm install

# Copy environment variables template (optional for Stage 1 mock mode)
cp .env.example .env.local

# Start local development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) — root `/` redirects straight to `/login`, where **Quick Role Preview** buttons let you inspect **Super Admin**, **Sales Exec**, and **Customer Portal** flows immediately.

### Build & Quality Commands

```bash
# Full quality gate (ESLint + strict TypeScript + Next.js production build)
pnpm run verify

# Individual checks
pnpm run lint           # ESLint 10 Flat Config + max-lines guard
pnpm run typecheck      # tsc --noEmit
pnpm run build          # Next.js 16.5.0 Turbopack production build
pnpm run format         # Prettier formatting across code & Markdown docs
pnpm run format:check   # Non-mutating formatting verification
pnpm run start          # Serve built production output
```

> [!NOTE]
> `package.json` includes an automatic `predev` script that clears `.next` whenever `.next/BUILD_ID` exists from `pnpm build` / `pnpm verify`, preventing stale manifest clashes when switching between production builds and `pnpm dev`.

---

## Project Structure (7-Layer Clean Separation)

```text
taxbeam-crm/
├── app/                                # Layer 7: Next.js App Router (SSR Pages, Shells & APIs)
│   ├── (auth)/                         # Split-screen Login & Forgot Password (no marketing site)
│   ├── (crm)/dashboard/                # CRM routes: dashboard, leads, pipeline, customers,
│   │                                   # calls, tasks, follow-ups, notifications, reports, settings
│   ├── (portal)/portal/                # Strictly isolated Customer Portal (/portal, /profile, /notifications)
│   ├── api/health/route.ts             # Health check endpoint (Stage-2 APIs expand here)
│   ├── globals.css                     # TaxBEAM Light Green @theme tokens
│   ├── layout.tsx                      # Root fonts (Inter), Providers & Toaster
│   ├── manifest.ts                     # Installable PWA web manifest
│   └── page.tsx                        # Redirects / -> /login
├── components/                         # Layer 6: Pure Presentation Components
│   ├── auth/                           # AuthBrandPanel, LoginForm
│   ├── icons/                          # TaxBeamLogo custom vector emblem
│   ├── layout/                         # Container, crm-shell (Sidebar/Topbar/FloatingCallBar), portal-shell
│   ├── modules/                        # Feature-scoped components (dashboard/, leads/)
│   ├── shared/                         # Reusable CRM blocks (ClickToCallButton, CallNotesModal,
│   │                                   # CreateTaskModal, ScheduleFollowUpModal, ActivityTimeline, NotificationBell)
│   └── ui/                             # Core atoms (Button, Input, Select, Switch, Modal, Drawer,
│                                       # DataTable, FilterBar, KpiCard, SegmentTabs, StatusBadge, Icon)
├── constants/                          # Layer 2A: Brand, routes, roles, nav menus, pipeline & call defaults
├── data/mock/                          # Layer 2B: Stage-1 UI-first dummy datasets (auth, users, crm, operations)
├── docs/                               # PRD, Tech Stack, Documentation Index & Phase 1 PDFs (SOW + Overview)
├── hooks/                              # Layer 5A: Categorized hooks (hooks/data/* & hooks/ui/*)
├── lib/                                # Layer 3: Validations (lib/validations/*), cn, date, format, export, mockStorage
├── providers/                          # QueryProvider & AuthProvider
├── public/                             # Tax Beam mark SVG & PWA Service Worker (sw.js)
├── services/                           # Layer 4: services/client/* & services/server/* (mock <-> API swap boundary)
├── stores/                             # Layer 5B: Zustand global stores (sessionStore, dialerStore, uiStore)
├── types/                              # Layer 1: Single authoritative TypeScript domain models & DTOs
├── .agents/                            # AI & Developer governance rules, TaxBeam UI skill & prompt templates
├── .github/                            # PR template & GitHub Actions CI workflow
├── AGENTS.md                           # Module routing matrix & Next.js 16 directives
├── ARCHITECTURE.md                     # Detailed system diagrams & 7-layer contracts
├── CHANGELOG.md                        # Version release log & verification matrix
├── CODE_OF_CONDUCT.md                  # Collaboration standards
├── CONTRIBUTING.md                     # Developer onboarding & commit standards
├── GEMINI.md                           # Agent pointer directives
├── README.md                           # Documentation root
├── SECURITY.md                         # Customer privacy & security policy
└── proxy.ts                            # Next.js 16 Edge Proxy route handler
```

---

## Design System & Responsive Breakpoints

### TaxBEAM Light Green Token Summary (`app/globals.css`)

| Token                                 | Hex                   | Semantic Usage                                                 |
| :------------------------------------ | :-------------------- | :------------------------------------------------------------- |
| `--color-canvas`                      | `#F6F7F2`             | Bright ivory-mint light canvas background                      |
| `--color-surface`                     | `#FFFFFF`             | Card, modal, drawer & table surface fill                       |
| `--color-surface-muted`               | `#EFF3E7`             | Capsule table header strip, pill search & subtle fills         |
| `--color-ink`                         | `#15180B`             | Primary headings, data numbers & high-contrast dark olive text |
| `--color-muted`                       | `#68705B`             | Secondary labels, hints & timestamps                           |
| `--color-lime`                        | `#D2EE39`             | Primary CTA buttons, active indicator dots & status highlights |
| `--color-forest`                      | `#1B3B2B`             | Deep forest links, dark split login showcase & Portal banner   |
| `--color-positive` / `--color-danger` | `#15803D` / `#C83E43` | Connected/won vs. overdue/missed status badges                 |

### Mobile-First Responsive Progression (`default < sm` → `sm` → `md` → `lg` → `xl`)

| Breakpoint        | Width       | Primary Layout Adaptations                                                                                         |
| :---------------- | :---------- | :----------------------------------------------------------------------------------------------------------------- |
| **Base (`< sm`)** | `< 640px`   | Single-column layout, drawer hamburger sidebar, stacked `<DataTable />` touch cards, `>= 44px` buttons             |
| **`sm:`**         | `>= 640px`  | 2-column form fields & KPI pairs, horizontal button wrapping, compact call floating bar                            |
| **`md:`**         | `>= 768px`  | 3-column filters/KPIs, full capsule-header `<DataTable />` view, horizontal Kanban Pipeline lanes, `540px` drawers |
| **`lg:`**         | `>= 1024px` | Persistent collapsible `CrmSidebar`, 50/50 split Login (`lg:grid-cols-2`), 4-column KPI strips                     |
| **`xl:`**         | `>= 1280px` | Full 5-column KPI row & topbar quick-actions inside `max-w-[1440px]`                                               |

---

## Reference Documentation & Support

- **Documentation Hub:** [`docs/README.md`](./docs/README.md)
- **Official Phase 1 SOW:** [`docs/TAX-BEAM-Phase1-SOW.pdf`](./docs/TAX-BEAM-Phase1-SOW.pdf)
- **Workflow Overview PDF:** [`docs/TaxBEAM-Overview.pdf`](./docs/TaxBEAM-Overview.pdf)
- **Service Provider:** InfoTechBrains CloudTech Private Limited ([https://infotechbrains.com](https://infotechbrains.com))
