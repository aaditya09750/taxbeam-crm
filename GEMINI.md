### TAXBEAM CRM — GEMINI AGENT OPERATING DIRECTIVES

![Gemini](https://img.shields.io/badge/Gemini-Directives_Active-1B3B2B?style=for-the-badge&logo=google&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16.5.0-000000?style=for-the-badge&logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Design System](https://img.shields.io/badge/Theme-TaxBEAM_Light_Green-D2EE39?style=for-the-badge&logo=sketch&logoColor=15180B)

Authoritative pointer file for Gemini & Antigravity autonomous agents working inside **Tax Beam CRM**.

**Client:** TAX BEAM (Phase 1)  
**Service Provider:** InfoTechBrains CloudTech Private Limited

---

## Autonomous Directives

1. **Master Charter:** Read and follow [AGENTS.md](./AGENTS.md) at the repository root for the Phase 1 Module Routing Matrix and verification protocol.
2. **Product & Scope Ingestion:** Before creating or modifying any business workflow, read [docs/TaxBEAM-PRD.md](./docs/TaxBEAM-PRD.md), [docs/TaxBEAM-TechStack-And-Architecture.md](./docs/TaxBEAM-TechStack-And-Architecture.md), and reference [docs/TAX-BEAM-Phase1-SOW.pdf](./docs/TAX-BEAM-Phase1-SOW.pdf). Never assume LMS features belong inside Tax Beam CRM.
3. **Design System & Responsive Rules:** Read [.agents/skills/taxbeam-ui/SKILL.md](./.agents/skills/taxbeam-ui/SKILL.md), [.agents/rules/ui-guidelines.md](./.agents/rules/ui-guidelines.md), and [.agents/rules/responsive-standards.md](./.agents/rules/responsive-standards.md). Enforce TaxBEAM Light Green design tokens and mobile-first `<sm -> sm -> md -> lg -> xl` breakpoints.
4. **7-Layer Code Separation & File Caps:** Follow [.agents/rules/code-organization-standards.md](./.agents/rules/code-organization-standards.md) and [.agents/rules/frontend-architecture.md](./.agents/rules/frontend-architecture.md). Keep every file modular (`max-lines: 1000` ESLint cap, target `<300` lines), keep types inside `types/`, schemas inside `lib/validations/`, mocks inside `data/mock/`, and side effects inside `services/` + `hooks/data/`.
5. **Documentation Standards:** Adhere to [.agents/rules/documentation-standards.md](./.agents/rules/documentation-standards.md) for all `.md` updates.
6. **Mandatory Reuse & Customer Privacy:** Always reuse `@/components/ui` and `@/components/shared` blocks, and never leak internal sales remarks or call logs into `app/(portal)/`.
7. **Deterministic Verification:** Always run `pnpm run format && pnpm run verify` cleanly before reporting work done.
