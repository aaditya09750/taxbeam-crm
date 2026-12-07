### TAXBEAM CRM — TECHNICAL STACK & TWO-STAGE ARCHITECTURE SPECIFICATION

![Next.js](https://img.shields.io/badge/Next.js-16.5.0-000000?style=for-the-badge&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.5-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-5.108.6-FF4154?style=for-the-badge&logo=reactquery&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-4.6.7-3E67B1?style=for-the-badge&logo=zod&logoColor=white)

Verified technology stack specification for **Tax Beam CRM**, detailing the installed Next.js 16 frontend stack (Stage 1 UI-First Prototype) and the zero-rewrite backend cutover blueprint (Stage 2 Production Integration).

**Project Location:** `c:\SharedData\Projects\InfoTechBrains\TaxBEAM\taxbeam-crm`  
**Service Provider:** InfoTechBrains CloudTech Private Limited

---

## 1. Verified Active Stack (`package.json`)

| Layer / Capability          | Technology                                         | Installed Version                  | Architectural Purpose                                                                                             |
| :-------------------------- | :------------------------------------------------- | :--------------------------------- | :---------------------------------------------------------------------------------------------------------------- |
| **Framework & Router**      | `next` (`Turbopack`)                               | `^16.5.0`                          | App Router SSR, Server Components, route groups (`(auth)`, `(crm)`, `(portal)`), `proxy.ts`, native `manifest.ts` |
| **UI Runtime**              | `react` / `react-dom`                              | `^19.3.1`                          | Concurrent rendering, Streaming `<Suspense>` boundaries                                                           |
| **Language**                | `typescript`                                       | `^6.0.3`                           | Strict static typing (`noExplicitAny` enforced; highest TS supported by `@typescript-eslint` `8.74.0`)            |
| **Styling Engine**          | `tailwindcss` / `@tailwindcss/postcss`             | `^4.3.5`                           | CSS-first `@theme` design tokens, mobile-first breakpoints (`<sm` → `sm` → `md` → `lg` → `xl`)                    |
| **Server State & Cache**    | `@tanstack/react-query`                            | `^5.108.6`                         | Cached queries, optimistic/invalidated mutations (`queryKey: ["taxbeam", ...]`), 5m default `staleTime`           |
| **Forms & Schemas**         | `react-hook-form` + `zod` + `@hookform/resolvers`  | `^7.93.0` / `^4.6.7` / `^7.0.12`   | Domain-scoped Zod validation schemas (`lib/validations/*`) bound to accessible `<FormField />` controls           |
| **Global Client State**     | `zustand`                                          | `^5.1.0`                           | Ephemeral session snapshot (`sessionStore`), active call bar (`dialerStore`), sidebar/mobile nav (`uiStore`)      |
| **URL Query State**         | `nuqs`                                             | `^2.10.3`                          | Shareable URL pagination, search & filter synchronization                                                         |
| **Charts & Visualizations** | `recharts`                                         | `^3.11.3`                          | Light-green calling pulse area charts & activity visualizations                                                   |
| **Icons & Feedback**        | `lucide-react` + `sonner`                          | `^1.88.0` / `^2.0.8`               | Centralized icon registry (`components/ui/Icon.tsx`) & stacked toast notifications                                |
| **Quality Tooling**         | `eslint` + `@next/eslint-plugin-next` + `prettier` | `^10.16.0` / `^16.5.0` / `^3.10.2` | Flat Config linting, `max-lines: 1000` monolith guard, deterministic formatting                                   |

---

## 2. Stage-1 UI-First vs. Stage-2 Production Cutover Design

```mermaid
flowchart LR
    UI["Components & Pages<br/>(components/*, app/*)"] --> Hooks["Custom Hooks<br/>(hooks/data/useCrmData.ts)"]
    Hooks --> ClientSvc["services/client/<br/>crmClientService.ts"]
    SSR["SSR Server Pages<br/>(app/**/page.tsx)"] --> ServerSvc["services/server/<br/>crmServerService.ts"]

    ClientSvc -->|Stage 1: DATA_MODE=mock| Mock["lib/mockStorage.ts<br/>+ data/mock/*"]
    ClientSvc -->|Stage 2: DATA_MODE=api| ApiRoutes["app/api/*<br/>Next.js Route Handlers"]
    ServerSvc -->|Stage 1| MockFixtures["data/mock/*"]
    ServerSvc -->|Stage 2| Prisma["Prisma ORM<br/>(PostgreSQL)"]
    ApiRoutes --> Prisma
    ApiRoutes --> Calling["lib/server/integrations/<br/>Zoom Phone & RingCentral"]
    ApiRoutes --> Notify["lib/server/notifications/<br/>SMTP Email + In-App"]
```

> [!IMPORTANT]
> **Zero-Rewrite Contract:** Components, hooks, types, and responsive layouts never access `localStorage` or database drivers directly. When moving from Stage 1 dummy data to Stage 2 live APIs, **only `services/`, `app/api/`, `lib/server/`, and `prisma/` change**.

---

## 3. Stage-2 Backend & Integration Architecture (Target Phase)

### 3.1 Planned Database Entities (PostgreSQL + Prisma)

- **`User` & `RolePermission`**: `SUPER_ADMIN`, `SALES_EXECUTIVE`, `CUSTOMER` credentials (`bcrypt`/hashed), module privileges, active status.
- **`PipelineStage` & `StageChangeLog`**: Dynamic configurable stages (`scope: LEAD | CUSTOMER`, `order`, `notifyOnEntry`) + immutable stage audit trail.
- **`Lead` & `Customer`**: Business & tax inquiry records, priority/temperature, owner relation, atomic Lead → Customer conversion link (`sourceLeadId`), and `portalEnabled` flag.
- **`CallLog` & `CallingConnection`**: Per-user/org Zoom Phone & RingCentral OAuth tokens, provider call SIDs, status, duration, recording reference, and polymorphic (`LEAD | CUSTOMER`) association.
- **`TaskItem`, `FollowUpItem` & `AppNotification`**: Scheduled follow-ups, task deadlines, overdue status flags, and multi-channel (`IN_APP`, `EMAIL`) alert delivery logs.
- **`BrandSettings`**: Client custom domain, logo URL, primary theme accents, and PWA metadata.

### 3.2 Edge Routing & Customer Portal Security Boundary

- **`proxy.ts` (`Next.js 16` Edge Proxy)**: Enforces role-based redirects at request edge (`/login` → authenticated `/dashboard` or `/portal`; blocks `CUSTOMER` from `/dashboard/*` and `SALES_EXECUTIVE` from `/dashboard/settings/*`).
- **SSR Field Projection**: `app/(portal)/portal/page.tsx` fetches strictly through `crmServerService.getPortalOverviewForCustomer()`, returning only verified profile info, public milestones, and client-safe status updates.
