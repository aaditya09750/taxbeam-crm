### TAXBEAM CRM — CHANGELOG

<p>
  <img src="https://img.shields.io/badge/Versioning-SemVer_2.0.0-1B3B2B?style=for-the-badge" alt="SemVer 2.0.0" />
  <img src="https://img.shields.io/badge/Format-Keep_a_Changelog-29523D?style=for-the-badge" alt="Keep a Changelog" />
  <img src="https://img.shields.io/badge/Latest_Release-v1.0.0-D2EE39?style=for-the-badge" alt="Latest Release v1.0.0" />
  <img src="https://img.shields.io/badge/Client-TAX_BEAM_(Phase_1)-15180B?style=for-the-badge" alt="TAX BEAM Phase 1" />
</p>

All notable documentation, architecture, design-system, and engineering milestones for **TaxBEAM CRM** (delivered by **InfoTechBrains CloudTech Private Limited** for **TAX BEAM — Phase 1**) are documented in this file.

This project adheres to **Semantic Versioning 2.0.0** (`MAJOR.MINOR.PATCH`) and follows the **Keep a Changelog** specification.

> [!NOTE]
> Phase 1 establishes the production frontend scaffold, TaxBEAM Light Green design system, modular domain architecture, Mobile-First responsive layout system (`<sm` -> `xl`), and enterprise governance suite ahead of Stage 2 database and integration wiring.

---

## [1.0.0] — 2026-12-07

### Added

- **Enterprise Documentation & SOW Archive (`docs/` & Root):**
  - Re-organized Phase 1 client source documents into `docs/TAX-BEAM-Phase1-SOW.pdf` and `docs/TaxBEAM-Overview.pdf`.
  - Authored `docs/README.md`, `docs/TaxBEAM-PRD.md`, and `docs/TaxBEAM-TechStack-And-Architecture.md`.
  - Added root enterprise documentation suite: `README.md`, `ARCHITECTURE.md`, `AGENTS.md`, `GEMINI.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, and `CODE_OF_CONDUCT.md`.
- **AI Agent & CI Governance (`.agents/` & `.github/`):**
  - Added `.agents/rules/documentation-standards.md` and upgraded workspace rules (`code-organization-standards.md`, `frontend-architecture.md`, `responsive-standards.md`, `ui-guidelines.md`).
  - Added `.agents/skills/taxbeam-ui/SKILL.md` and `.agents/prompts/` workflows (`auth-flow`, `flow-form`, `module-dashboard`, `recipe-component`).
  - Added `.github/PULL_REQUEST_TEMPLATE.md` and `.github/workflows/ci.yml` enforcing formatting, lint, typecheck, and build verification.
- **Core App Router Route Architecture (`app/`):**
  - Auth routes: `/login` and `/forgot-password`.
  - Staff & Admin CRM workspace routes: `/dashboard`, `/dashboard/leads`, `/dashboard/pipeline`, `/dashboard/customers`, `/dashboard/calls`, `/dashboard/tasks`, `/dashboard/follow-ups`, `/dashboard/notifications`, `/dashboard/reports`, and `/dashboard/settings`.
  - Client Portal routes: `/portal`, `/portal/profile`, and `/portal/notifications`.
  - System endpoints: `/api/health`, `/manifest.webmanifest`, and root `/` entrypoint with `proxy.ts` request boundary.

### Changed

- **Latest Toolchain Upgrade:** Upgraded core dependencies to latest verified releases: `next` (`^16.5.0`), `react` & `react-dom` (`^19.3.1`), `typescript` (`^6.0.3`), `tailwindcss` & `@tailwindcss/postcss` (`^4.3.5`), `@tanstack/react-query` (`^5.108.6`), `zod` (`^4.6.7`), `react-hook-form` (`^7.93.0`), `zustand` (`^5.1.0`), `nuqs` (`^2.10.3`), `recharts` (`^3.11.3`), `lucide-react` (`^1.88.0`), `sonner` (`^2.0.8`), `eslint` (`^10.16.0`), and `prettier` (`^3.10.2`) under `pnpm@12.5.1`.
- **TaxBEAM Light Green Visual Identity (`app/globals.css`):** Replaced legacy heavy UI palettes with the Warm Sage Canvas (`#F6F7F2`), Crisp White Surface (`#FFFFFF`), Electric Lime Accent (`#D2EE39`), and Deep Forest (`#1B3B2B`) token system while preserving clean CRM operational flows.
- **Mobile-First Responsive Architecture:** Standardized breakpoints across Tailwind default (`<640px`), `sm` (`>=640px`), `md` (`>=768px`), `lg` (`>=1024px`), and `xl` (`>=1280px`) with drawer-based mobile navigation and zero horizontal overflow.

### Security

- Enabled Next.js 16 `proxy.ts` edge boundary and Zero-`any` strict TypeScript enforcement (`@typescript-eslint/no-explicit-any: "error"`).
- Excluded raw secrets and production credentials from repository templates and documentation artifacts.

---

## [0.1.0] — 2026-12-07

### Added

- **Initial Modular Scaffold:** Created clean `taxbeam-crm` workspace separated from legacy monolithic patterns, implementing ESLint `max-lines` (`1000`-line hard warning cap excluding blanks/comments, targeting modular `<300`-line files) and strict module boundaries.
- **Base Build Verification:** Confirmed clean `pnpm run verify` pass (`eslint .`, `tsc --noEmit`, and `next build` compiling `20/20` static routes).

---

## Quality Verification Matrix

| Check                | Command                 | Expected Target                     | Status   |
| :------------------- | :---------------------- | :---------------------------------- | :------- |
| **Formatting**       | `pnpm run format:check` | 0 Prettier formatting diffs         | Verified |
| **Static Lint**      | `pnpm run lint`         | 0 ESLint errors (`no-explicit-any`) | Verified |
| **Type Safety**      | `pnpm run typecheck`    | 0 TypeScript 6.0.3 errors           | Verified |
| **Production Build** | `pnpm run build`        | Clean Next.js 16.5.0 compilation    | Verified |
| **Unified Gate**     | `pnpm run verify`       | Lint + Typecheck + Build combined   | Verified |

---

<p align="center">
  <em>Maintained by <strong>InfoTechBrains CloudTech Private Limited</strong> for <strong>TAX BEAM — Phase 1</strong>.</em>
</p>
