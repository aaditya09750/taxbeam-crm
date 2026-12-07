### TAXBEAM CRM — FRONTEND & SSR ARCHITECTURE STANDARDS

<p>
  <img src="https://img.shields.io/badge/Next.js-16.5.0_App_Router-1B3B2B?style=for-the-badge" alt="Next.js 16.5.0" />
  <img src="https://img.shields.io/badge/TanStack_Query-v5.108-15803D?style=for-the-badge" alt="TanStack Query v5" />
  <img src="https://img.shields.io/badge/RHF_%2B_Zod-7.93_%2F_4.6-29523D?style=for-the-badge" alt="RHF + Zod" />
  <img src="https://img.shields.io/badge/Zustand_%2B_nuqs-Client_%26_URL-D2EE39?style=for-the-badge" alt="Zustand + nuqs" />
</p>

Authoritative rules governing SSR rendering boundaries, four-tier state segregation, performance debouncing, and schema validation in **TaxBEAM CRM**.

---

## 1. Server-First Rendering & Edge Proxy Boundary

- **Default to Server Components:** All `app/**/page.tsx` and `layout.tsx` entrypoints stay Server Components setting Next.js `metadata` and performing initial SSR projection via `crmServerService`.
- **Next.js 16 `proxy.ts`:** Route-level request inspection lives in root `proxy.ts` (Next.js 16 standard replacement for deprecated `middleware.ts`).
- **Client Island Isolation:** Place `"use client"` strictly at interactive boundary modules (`*Content.tsx`, modals, drawers, filter bars, and forms).
- **Customer Privacy Isolation:** `app/(portal)/portal/*` executes strictly within `PortalShell` and receives sanitized projections so internal executive notes, call logs, and admin settings never reach Customer bundles.

---

## 2. Four-Tier State Taxonomy (Strict Segregation)

```mermaid
flowchart TD
    Svc["services/client/*<br/>(Stage-1 Mock / Stage-2 REST API)"] -->|Server Entity Cache| RQ["TanStack Query v5<br/>(hooks/data/useCrmData.ts)"]
    URL["Browser URL Query"] <-->|Shareable Table Filters| Nuqs["nuqs / Search State"]
    Session["Auth, Dialer & Sidebar"] -->|Global Client State| Zustand["Zustand Stores<br/>(sessionStore, dialerStore, uiStore)"]
    UI["Component Toggles & Drawers"] -->|Ephemeral Local State| Local["React useState"]
```

| State Tier          | Owner Package           | Owned Domain Data                                                                                          | Rule                                                   |
| :------------------ | :---------------------- | :--------------------------------------------------------------------------------------------------------- | :----------------------------------------------------- |
| **Server State**    | `@tanstack/react-query` | Leads, Customers, Pipeline Stages, Calls, Tasks, Follow-Ups, Notifications, Users                          | Never mirror React Query results into local `useState` |
| **URL State**       | `nuqs`                  | Search query `q`, filters, sorting, active tab parameters                                                  | Keep bookmarkable filter views synchronized            |
| **Global Client**   | `zustand`               | Active demo/session user (`sessionStore`), click-to-call dialer (`dialerStore`), mobile drawer (`uiStore`) | Never store CRM entity tables inside Zustand           |
| **Local Ephemeral** | `useState`              | Drawer open boolean, active row ID, modal visibility                                                       | Scoped strictly to owning UI leaf component            |

---

## 3. Performance, Forms & Dirty-State Protection

- **Mandatory Search Debouncing:** Every search input feeding table or Kanban filters MUST debounce via `useDebounce(query, 300)` imported from `@/hooks`.
- **Schema-Driven Forms (`react-hook-form` + `zod`):** Bind forms via `@hookform/resolvers/zod` against `lib/validations/*` (`auth.ts`, `crm.ts`, `leads.ts`) paired with `<FormField />`, `<Input />`, `<Textarea />`, and `<Select />`.
- **Dirty Form Guard (`useDirtyWarning`):** Multi-field creation modals (e.g., Lead creation, Call disposition, Task scheduling) attach `useDirtyWarning(formState.isDirty)` to warn before discarding unsaved client inputs.
- **Zero-Rewrite Backend Cutover:** Components and hooks call `services/client/*` exclusively — never invoke `window.localStorage` directly inside `app/` or `components/`.
