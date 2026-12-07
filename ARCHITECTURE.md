### TAXBEAM CRM — SYSTEM ARCHITECTURE & ENGINEERING DESIGN

![Architecture](https://img.shields.io/badge/Architecture-7--Layer_Clean_SSR-1B3B2B?style=for-the-badge&logo=blueprint&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16.5.0-000000?style=for-the-badge&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Mermaid](https://img.shields.io/badge/Mermaid-System_Diagrams-FF3670?style=for-the-badge&logo=mermaid&logoColor=white)

Comprehensive architectural blueprint governing Server-First SSR execution, 7-layer domain separation, role-scoped Customer Portal isolation, Click-to-Call workflows, and zero-rewrite Stage-1-to-Stage-2 scalability for **Tax Beam CRM**.

**Client:** TAX BEAM (Phase 1)  
**Service Provider:** InfoTechBrains CloudTech Private Limited ([https://infotechbrains.com](https://infotechbrains.com))

---

## Core Architectural Principles

**Server-First App Router & Isolated Client Islands** — Root layouts, metadata, and customer portal summaries execute on the server as React Server Components (`app/**/page.tsx`), delegating stateful searches, drawers, and modals strictly to `*Content.tsx` `"use client"` leaf containers wrapped in `<Suspense>`.

**Strict 7-Layer Separation (`max-lines: 1000` ESLint Guard)** — Domain interfaces (`types/`), dummy fixtures (`data/mock/`), Zod schemas (`lib/validations/`), data clients (`services/`), hooks (`hooks/`), and UI components (`components/`) stay strictly separated to eliminate monolithic `4,000+` line files.

**Single Reusable UI System (`TaxBEAM Light Green UI`)** — All grids (`<DataTable />`), filters (`<FilterBar />`), selects (`<Select />`), modals (`<Modal />`), drawers (`<Drawer />`), and CRM blocks (`<ClickToCallButton />`, `<ActivityTimeline />`) live cleanly in `components/ui/` and `components/shared/` without per-page CSS duplication.

**Customer Privacy Enforcement at SSR Boundary** — Customer Portal routes (`app/(portal)/portal/*`) use dedicated `PortalShell` chrome and server projection (`crmServerService.getPortalOverviewForCustomer`) so internal sales notes, call recordings, and internal executive tasks never touch Customer bundles.

---

## 1. System Context Diagram (C4 Level 1)

```mermaid
graph TD
    Admin["Super Administrator<br/>(Desktop / Tablet / Mobile PWA)"]
    Exec["Sales Executive<br/>(Desktop / Mobile PWA)"]
    Customer["Tax Beam Client<br/>(Private Customer Portal)"]

    subgraph TaxBeamSystem["Tax Beam CRM Platform (Next.js 16.5 App Router)"]
        Proxy["Edge Proxy Guard<br/>(proxy.ts)"]
        SSR["SSR App Routes<br/>((auth), (crm), (portal))"]
        Services["Client & Server Services<br/>(services/client + services/server)"]
        Notifications["In-App & Email Dispatcher<br/>(NotificationBell + Stage 2 SMTP)"]
    end

    Zoom["Zoom Phone API<br/>(Click-to-Call, Logs, Recordings)"]
    RingCentral["RingCentral API<br/>(Click-to-Call, Logs, Recordings)"]
    Database["PostgreSQL + Prisma<br/>(Stage 2 Persistence)"]

    Admin --> Proxy
    Exec --> Proxy
    Customer --> Proxy
    Proxy --> SSR
    SSR --> Services
    Services --> Notifications
    Services -.->|Stage 2 Calling| Zoom
    Services -.->|Stage 2 Calling| RingCentral
    Services -.->|Stage 2 Cutover| Database
```

---

## 2. Request & SSR Streaming Pipeline

```mermaid
flowchart LR
    Request["Incoming HTTP Request"] --> Proxy["proxy.ts<br/>(Static, API & Role Edge Pass)"]
    Proxy --> RootLayout["app/layout.tsx<br/>(Inter Font, QueryProvider, NuqsAdapter, AuthProvider)"]

    RootLayout --> AuthRoute["(auth)/login<br/>Split Brand + Sign In"]
    RootLayout --> CrmLayout["(crm)/layout.tsx -> CrmShell<br/>(Sidebar, Topbar, ActiveCallFloatingBar)"]
    RootLayout --> PortalLayout["(portal)/layout.tsx -> PortalShell<br/>(Isolated Customer Header & Nav)"]

    CrmLayout --> PageSSR["dashboard/<module>/page.tsx<br/>(Metadata + Server Prefetch + Suspense)"]
    PageSSR --> ClientContent["<Module>Content.tsx ('use client')<br/>(FilterBar, KPIs, DataTable, Drawer)"]
```

---

## 3. Click-to-Call & Post-Call Timeline Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Exec as Sales Executive
    participant UI as ClickToCallButton
    participant Store as dialerStore (Zustand)
    participant Bar as ActiveCallFloatingBar
    participant Modal as CallNotesModal
    participant Hook as useLeadMutations
    participant Svc as crmClientService

    Exec->>UI: Clicks Call on Lead / Customer / Follow-Up
    UI->>Store: startCall({ entityType, entityId, phoneNumber, provider })
    Store-->>Bar: Mounts persistent timer pill across routes
    Exec->>Bar: Completes call & clicks Log Notes
    Bar->>Store: openNotesModal()
    Store-->>Modal: Opens Zod-validated outcome & notes modal
    Exec->>Modal: Enters Call Outcome + Remarks & Submits
    Modal->>Hook: logCall.mutateAsync(...)
    Hook->>Svc: Saves CallLog + invalidates ["taxbeam"] queries
    Svc-->>UI: Refreshes Calls table, Dashboard metrics & ActivityTimeline
```

---

## 4. 7-Layer Dependency Topography

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                             app/ & proxy.ts                             │
│         (Auth, CRM & Portal Route Groups, SSR Metadata, REST APIs)      │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ imports
┌────────────────────────────────────▼────────────────────────────────────┐
│                              components/                                │
│  ├── ui/         (Button, Input, Select, Switch, DataTable, FilterBar)  │
│  ├── icons/      (TaxBeamLogo + Icon registry)                          │
│  ├── auth/       (AuthBrandPanel, LoginForm)                            │
│  ├── layout/     (Container, CrmShell, PortalShell)                     │
│  ├── shared/     (ClickToCallButton, CallNotesModal, ActivityTimeline)  │
│  └── modules/    (Feature components: dashboard/, leads/, etc.)         │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ imports
┌────────────────────────────────────▼────────────────────────────────────┐
│                       Domain Support & Data Layers                      │
│  ├── hooks/      (hooks/data/useCrmData, useAuth; hooks/ui/useDebounce) │
│  ├── stores/     (sessionStore, dialerStore, uiStore)                   │
│  ├── services/   (services/client/* <-> services/server/*)              │
│  ├── lib/        (validations/* Zod schemas, date, format, mockStorage) │
│  ├── constants/  (brand, routes, roles, navigation, pipeline, calling)  │
│  ├── data/mock/  (Stage-1 fixtures: auth, users, crm, operations)       │
│  └── types/      (Single source of truth: core/, modules/, auth, rbac)  │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Role-Based Navigation & Customer Privacy Flow

```mermaid
flowchart TD
    User["Authenticated Session (sessionStore)"] --> Check{Role Check}
    Check -->|SUPER_ADMIN| AdminNav["Full CrmSidebar:<br/>Dashboard, Leads, Pipeline, Customers,<br/>Calls, Tasks, Follow-Ups, Alerts, Reports, Settings"]
    Check -->|SALES_EXECUTIVE| ExecNav["Scoped CrmSidebar:<br/>Dashboard, Leads, Pipeline, Customers,<br/>Calls, Tasks, Follow-Ups, Notifications"]
    Check -->|CUSTOMER| PortalOnly["Isolated PortalShell (/portal):<br/>My Status, Business Profile, Updates<br/>(CRM Sidebar, Notes & Calls Never Mounted)"]
```

---

## 6. Security, Resilience & Mobile-First Engineering

1. **Responsive Layout Resilience (`< sm` → `xl`):** `<DataTable />` renders stacked mobile entity cards below `md` (`block md:hidden`) with `>= 44px` tap buttons, transitioning smoothly to the horizontal capsule-header table at `md+`.
2. **Stage-2 Secret Hygiene:** Calling credentials (`ZOOM_PHONE_CLIENT_SECRET`, `RINGCENTRAL_CLIENT_SECRET`), `DATABASE_URL`, `NEXTAUTH_SECRET`, and `SMTP_PASS` remain strictly server-side without `NEXT_PUBLIC_` exposure.
3. **Production Quality Gate:** Every change must pass `pnpm run format:check`, `pnpm run lint`, `pnpm run typecheck`, and `pnpm run build` (`pnpm run verify`).
