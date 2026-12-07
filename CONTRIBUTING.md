### TAXBEAM CRM — CONTRIBUTING GUIDE

<p>
  <img src="https://img.shields.io/badge/PRs-Welcome-1B3B2B?style=for-the-badge" alt="PRs Welcome" />
  <img src="https://img.shields.io/badge/TypeScript-Zero_Any-15803D?style=for-the-badge" alt="TypeScript Zero Any" />
  <img src="https://img.shields.io/badge/Package_Manager-pnpm_12.5-D2EE39?style=for-the-badge" alt="pnpm 12.5" />
  <img src="https://img.shields.io/badge/Standards-InfoTechBrains-15180B?style=for-the-badge" alt="InfoTechBrains" />
</p>

Welcome to **TaxBEAM CRM** — developed by **InfoTechBrains CloudTech Private Limited** for **TAX BEAM (Phase 1)**. Every contribution is held to production SaaS standards: crisp SSR boundaries, strict modular separation, mobile-first responsiveness, and zero monolithic components.

---

## 1. Prerequisites

| Tool        | Required Version            | Verification Command |
| :---------- | :-------------------------- | :------------------- |
| **Node.js** | `>= 22.0.0` (LTS)           | `node -v`            |
| **pnpm**    | `12.5.1` (`packageManager`) | `pnpm -v`            |
| **Git**     | `>= 2.40`                   | `git --version`      |

> [!IMPORTANT]
> Always use `pnpm` inside `taxbeam-crm/`. Never commit `package-lock.json`, `yarn.lock`, or `bun.lock` files.

---

## 2. Local Development Setup

```bash
# 1. Navigate to the workspace root
cd c:\SharedData\Projects\InfoTechBrains\TaxBEAM\taxbeam-crm

# 2. Install workspace dependencies
pnpm install

# 3. Run the Next.js development server
pnpm run dev

# 4. Run full static analysis + build verification before any PR
pnpm run format:check
pnpm run verify
```

### Standard Workspace Scripts

| Script                  | Underlying Command                                      | Purpose                                           |
| :---------------------- | :------------------------------------------------------ | :------------------------------------------------ |
| `pnpm run dev`          | `next dev` (with `predev` stale build cleaner)          | Start local development server                    |
| `pnpm run dev:turbo`    | `next dev --turbo`                                      | Start Turbopack development server                |
| `pnpm run format`       | `prettier --write .`                                    | Auto-format code & documentation                  |
| `pnpm run format:check` | `prettier --check .`                                    | Verify formatting in CI                           |
| `pnpm run lint`         | `eslint .`                                              | Check lint, Zero-`any`, and 1,000-line ESLint cap |
| `pnpm run typecheck`    | `tsc --noEmit`                                          | Run strict TypeScript 6 compiler check            |
| `pnpm run verify`       | `pnpm run lint && pnpm run typecheck && pnpm run build` | Mandatory pre-merge release gate                  |

---

## 3. Architecture & Code Quality Rules

### 3.1 Server vs. Client Components (Next.js 16)

- Keep all `page.tsx` and `layout.tsx` files as **Server Components** by default.
- Isolate `"use client"` directives to thin leaf interactive containers (filter bars, forms, modals, charts, interactive tables).
- Use `proxy.ts` (Next.js 16 edge convention) for request guards instead of deprecated `middleware.ts`.

### 3.2 Zero-`any` & File Size Discipline

- **`@typescript-eslint/no-explicit-any` is `"error"`** — every prop, form schema (`zod` + `react-hook-form`), API response, and utility helper must be explicitly typed.
- **`max-lines` is `"warn"` at `1000` lines** (skipping blank lines and comments) — target modular single-purpose files (`<= 300` lines ideal) by extracting sub-components, domain hooks, column configs, and formatters well before limits.

### 3.3 TaxBEAM Light Green Design Tokens & Mobile-First Rules

- Always consume semantic tokens from `app/globals.css` (`--color-canvas`, `--color-surface`, `--color-lime`, `--color-forest`, `--color-ink`, `--color-line`) instead of ad-hoc hex values.
- Write base styles for mobile (`<640px`), scaling progressively with `sm:`, `md:`, `lg:`, and `xl:`. Never introduce horizontal viewport overflow (`overflow-x`).

---

## 4. Commit Message Convention

We follow **Conventional Commits** for clean automated changelogs and traceable code reviews:

| Prefix      | Usage                                           | Example                                                  |
| :---------- | :---------------------------------------------- | :------------------------------------------------------- |
| `feat:`     | New feature, route, or capability               | `feat(leads): add bulk CSV reassignment modal`           |
| `fix:`      | Bug fix or visual regression patch              | `fix(mobile): resolve drawer z-index clipping below sm`  |
| `docs:`     | Documentation, `.agents/`, or SOW index updates | `docs(prd): sync Phase 1 milestone tables`               |
| `style:`    | Token or Prettier formatting updates only       | `style: apply prettier formatting across docs`           |
| `refactor:` | Structural cleanup without behavior change      | `refactor(pipeline): extract stage column config helper` |
| `chore:`    | Dependencies, CI workflows, or tooling updates  | `chore(ci): enforce pnpm run verify on pull requests`    |

---

## 5. Pull Request Workflow

```mermaid
flowchart LR
    A[Create Feature Branch] --> B[Implement Within Domain Boundaries]
    B --> C[Run pnpm run format]
    C --> D[Run pnpm run verify]
    D --> E[Complete PR Template Checklist]
    E --> F[Peer Review & Merge]
```

1. Ensure every new route or component matches `.agents/rules/` and `.agents/skills/taxbeam-ui/SKILL.md`.
2. Update `CHANGELOG.md` under `[Unreleased]` or the active release section for user-facing or architectural changes.
3. Verify `pnpm run format:check && pnpm run verify` passes locally with zero errors before opening your Pull Request.

---

<p align="center">
  <em>Maintained by <strong>InfoTechBrains CloudTech Private Limited</strong> for <strong>TAX BEAM — Phase 1</strong>.</em>
</p>
