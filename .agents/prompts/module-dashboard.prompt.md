---
description: Build or upgrade a CRM workspace module (/dashboard/<slug>) or Customer Portal route (/portal/*) in TaxBEAM CRM.
---

### TAXBEAM CRM — MODULE DASHBOARD & PORTAL VIEW PROMPT

Use this playbook when extending any of the Phase 1 workspace modules (`leads`, `pipeline`, `customers`, `calls`, `tasks`, `follow-ups`, `notifications`, `reports`, `settings`, or `portal`).

---

## 1. Required Reference Files

1. Read `AGENTS.md`, `types/modules/<slug>.ts`, and `docs/TaxBEAM-PRD.md`.
2. Read `.agents/rules/code-organization-standards.md`, `.agents/rules/responsive-standards.md`, and `.agents/skills/taxbeam-ui/SKILL.md`.
3. Inspect `hooks/data/useCrmData.ts`, `services/client/crmClientService.ts`, and `services/server/crmServerService.ts`.

---

## 2. Module Composition Pattern

```mermaid
flowchart TD
    Page["app/**/page.tsx<br/>(Thin Server Component + Metadata + SSR Data)"] --> Client["*Content.tsx<br/>('use client' Coordinator <= 300 Lines Ideal)"]
    Client --> Hooks["hooks/data/useCrmData.ts + useDebounce(300)"]
    Client --> Top["Header Actions + Optional KPI Row (KpiCard)"]
    Client --> Filters["FilterBar + SegmentTabs + Select"]
    Client --> View["DataTable (Mobile Cards <md / Capsule Table md+)<br/>or Kanban / GreenTrendChart"]
    Client --> Overlay["Drawer / Modal (LeadDetailDrawer, CreateTaskModal, etc.)"]
```

### Strict Checklist

- **SSR First:** Keep `page.tsx` slim and server-rendered; never sprinkle client event handlers inside `page.tsx`.
- **Single-Source Queries:** Fetch entities via `useCrmData` TanStack Query hooks (`staleTime: 5m`) and invalidate related queries cleanly on mutations.
- **Debounced Filtering:** Wrap search strings in `useDebounce(query, 300)` and pass `min-w-0` on grid/flex containers.
- **CSV Export (`lib/export.ts`):** Route downloadable reports through `exportRowsToCsv` rather than duplicating CSV string builders.
- **Mobile-First:** Provide a complete `renderMobileCard` callback on `<DataTable />` so viewports below `md` (`768px`) never rely on horizontal table scrolling to read primary record details.
- **No Monoliths:** Extract sub-cards, table column builders, or forms into `components/modules/<slug>/*` cleanly so files remain crisp (`eslint` warns at `1000` lines; target well under `300`).

---

## 3. Verification Gate

```bash
pnpm run format && pnpm run verify
```
