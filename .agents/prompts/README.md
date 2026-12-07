### TAXBEAM CRM — AUTONOMOUS WORKFLOW PROMPTS INDEX

<p>
  <img src="https://img.shields.io/badge/Workflows-Task_Scoped-1B3B2B?style=for-the-badge" alt="Task Scoped" />
  <img src="https://img.shields.io/badge/Client-TAX_BEAM_(Phase_1)-D2EE39?style=for-the-badge" alt="TAX BEAM Phase 1" />
</p>

Task-scoped agent playbooks designed for **TaxBEAM CRM**. Load **only the prompt matching the requested task type** rather than stuffing unnecessary rules into the conversation context.

---

## 1. Available Prompts

| Prompt File                                                  | When to Use                                                                                | Core Enforced Architecture                                                                                       |
| :----------------------------------------------------------- | :----------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------- |
| [`module-dashboard.prompt.md`](./module-dashboard.prompt.md) | Building or updating CRM operational routes (`/dashboard/*`) or Portal views (`/portal/*`) | Thin SSR `page.tsx` + `*Content.tsx` + `FilterBar` + `DataTable` + `Drawer` + `useCrmData`                       |
| [`flow-form.prompt.md`](./flow-form.prompt.md)               | Implementing Lead, Call Note, Task, Follow-Up, or Settings creation/edit forms             | `react-hook-form` + `@hookform/resolvers/zod` + `lib/validations/*` + `FormField` + `useDirtyWarning`            |
| [`auth-flow.prompt.md`](./auth-flow.prompt.md)               | Editing `/login`, `/forgot-password`, Quick Role Preview, `proxy.ts`, or RBAC guards       | `authService` + `sessionStore` + `AuthBrandPanel` + `LoginForm` + Super Admin / Sales Exec / Customer boundaries |
| [`recipe-component.prompt.md`](./recipe-component.prompt.md) | Authoring or refactoring reusable primitives in `components/ui/` or `components/shared/`   | TaxBEAM Light Green `@theme` tokens (`app/globals.css`) + mobile-first `<sm` -> `xl` cascade                     |

---

## 2. Standard Execution Sequence

```mermaid
flowchart LR
    Read["1. Read AGENTS.md +<br/>Relevant Rule & Prompt"] --> Implement["2. Implement Across<br/>7 Clean Layers"]
    Implement --> Format["3. Run pnpm run format"]
    Format --> Verify["4. Run pnpm run verify"]
```

Always finish every task by confirming `pnpm run format:check && pnpm run verify` exits `0`.
