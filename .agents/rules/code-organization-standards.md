### TAXBEAM CRM — 7-LAYER CODE ORGANIZATION STANDARDS

<p>
  <img src="https://img.shields.io/badge/Architecture-7--Layer_Separation-1B3B2B?style=for-the-badge" alt="7-Layer Separation" />
  <img src="https://img.shields.io/badge/TypeScript-6.0.3_Zero_Any-15803D?style=for-the-badge" alt="TypeScript Zero Any" />
  <img src="https://img.shields.io/badge/Zod-Domain_Schemas-29523D?style=for-the-badge" alt="Zod Schemas" />
  <img src="https://img.shields.io/badge/ESLint-max--lines_1000-D2EE39?style=for-the-badge" alt="ESLint max-lines 1000" />
</p>

Authoritative repository governance defining the **7-Layer Single-Responsibility Architecture** in `taxbeam-crm`. Every human engineer and AI agent MUST respect strict unidirectional imports across all root folders (`"@/*": ["./*"]`).

---

## 1. The 7 Unidirectional Layers

```mermaid
flowchart TD
    subgraph Contracts["1. Contracts, Constants & Seeds"]
        Types["types/core, types/modules/*, rbac.ts, auth.ts<br/>(Interfaces, Enums & DTOs)"]
        Constants["constants/*.ts<br/>(Routes, Roles, Brand, Calling, Pipeline)"]
        Data["data/mock/*.ts<br/>(Stage-1 Seed Payloads & Users)"]
        Validations["lib/validations/*.ts & lib/*.ts<br/>(Zod Schemas, Formatters & Storage Helpers)"]
    end

    subgraph Logic["2. Services, Stores & Hooks"]
        Services["services/client/* & services/server/*<br/>(Stage-1 Mock / Stage-2 REST & SSR Projection)"]
        Stores["stores/*.ts<br/>(sessionStore, dialerStore, uiStore)"]
        Hooks["hooks/data/* & hooks/ui/*<br/>(React Query Hooks & Reusable UI Hooks)"]
    end

    subgraph Presentation["3. Icons, UI Primitives & App Router"]
        Icons["components/icons/* & components/ui/Icon.tsx<br/>(Brand SVG & Icon Registry)"]
        UI["components/ui/*, components/shared/*, components/layout/*<br/>(Pure Reusable Primitives & Shells)"]
        Modules["components/modules/* & components/auth/*<br/>(Feature Containers, Drawers & Modals)"]
        Pages["app/**/page.tsx & *Content.tsx<br/>(Thin SSR Routes & Client Islands)"]
    end

    Types --> Services
    Types --> Hooks
    Types --> UI
    Constants --> Services
    Constants --> UI
    Data --> Services
    Validations --> Services
    Validations --> Modules
    Services --> Hooks
    Stores --> Hooks
    Hooks --> Modules
    Icons --> UI
    UI --> Shared["components/shared/*"]
    Shared --> Modules
    Modules --> Pages
```

---

## 2. Layer-by-Layer Contracts & Prohibitions

### Layer 1: Domain-Grouped Types (`types/`)

- **Paths:** `types/core/common.ts`, `types/modules/{calls,customers,follow-ups,leads,notifications,pipeline,portal,reports,settings,tasks}.ts`, `types/rbac.ts`, `types/auth.ts`, and barrel `types/index.ts`.
- **Rule:** Declare every domain interface, union, and DTO in `types/`. **Never** define domain models inside `services/`, `hooks/`, or `components/` (except component-local `Props` interfaces).

### Layer 2: Constants & Mock Fixtures (`constants/` & `data/mock/`)

- **Paths:** `constants/{brand,calling,navigation,pipeline,roles,routes}.ts` and `data/mock/{auth,crm,operations,users}.ts` re-exported via `constants/index.ts` and `data/index.ts`.
- **Rule:** Keep static routes, role navigation matrices, and seed datasets here. **Never** embed hardcoded dummy arrays inside UI modules or services.

### Layer 3: Validation Schemas & Helpers (`lib/`)

- **Paths:** `lib/validations/{auth,crm,leads}.ts` plus focused utilities `lib/{cn,date,export,format,mockStorage,toast}.ts`.
- **Rule:** Keep domain Zod schemas cleanly separated under `lib/validations/`. Never mix unrelated schemas in one monolith file.

### Layer 4: Vector Icons (`components/icons/` & `components/ui/Icon.tsx`)

- **Paths:** Brand vectors in `components/icons/TaxBeamLogo.tsx` and crisp Lucide registry in `components/ui/Icon.tsx`.
- **Rule:** 100% of icons flow through `<Icon name="..." />` or `components/icons/`. Raw `<svg>` tags inside CRM feature pages and Unicode emojis in UI chrome are prohibited.

### Layer 5: Client & Server Services (`services/`)

- **Paths:** `services/client/{authService,crmClientService}.ts` and `services/server/crmServerService.ts`.
- **Rule:** Client services interact with Stage-1 `lib/mockStorage.ts` (ready for Stage-2 REST cutover) and contain zero React hooks. Server services project sanitized subsets (especially Customer Portal projections) cleanly for React Server Components.

### Layer 6: Hooks & Global Stores (`hooks/` & `stores/`)

- **Paths:** `hooks/data/{useAuth,useCrmData}.ts`, `hooks/ui/{useBodyScrollLock,useDebounce,useDirtyWarning,useDismiss}.ts`, and `stores/{sessionStore,dialerStore,uiStore}.ts`.
- **Rule:** Never scatter raw `localStorage` calls or duplicate query keys across UI components; centralize data queries and mutations in `hooks/data/`.

### Layer 7: Reusable Primitives & App Router (`components/` & `app/`)

- **Paths:** `components/ui/*`, `components/shared/*`, `components/layout/{crm-shell,portal-shell}/*`, `components/modules/*`, `components/auth/*`, and `app/{(auth),(crm),(portal),api/health}/*`.
- **Rule:** Route `page.tsx` files stay thin SSR guards/metadata entrypoints delegating interactive workflows to `*Content.tsx`.

> [!IMPORTANT]
> **File Size Budget:** `eslint.config.mjs` enforces `"max-lines": ["warn", { max: 1000, skipBlankLines: true, skipComments: true }]` and `"@typescript-eslint/no-explicit-any": "error"`. Target modular files well under **300 lines** to prevent monolithic sprawl.
