---
description: Author or modify authentication, password recovery, proxy boundary, and RBAC persona routing in TaxBEAM CRM.
---

### TAXBEAM CRM — AUTH FLOW & RBAC PROMPT

Follow these rules strictly when editing `/login`, `/forgot-password`, `providers/AuthProvider.tsx`, `proxy.ts`, or role guards:

---

## 1. Required Context Reading

1. Read `AGENTS.md`, `constants/roles.ts`, `constants/routes.ts`, and `types/rbac.ts`.
2. Read `services/client/authService.ts`, `stores/sessionStore.ts`, `hooks/data/useAuth.ts`, and `lib/validations/auth.ts`.
3. Read `.agents/rules/frontend-architecture.md` and `.agents/skills/taxbeam-ui/SKILL.md`.

---

## 2. Phase 1 RBAC Matrix (3 Primary Roles)

| Role              | Default Entrypoint | Authorized Workspace                                                                                                     | Restrictions                                                             |
| :---------------- | :----------------- | :----------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------- |
| **`SUPER_ADMIN`** | `/dashboard`       | All `/dashboard/*` modules, Stage pipeline CRUD, Team Roster, Calling connections                                        | Full administrative access                                               |
| **`SALES_EXEC`**  | `/dashboard`       | Assigned `/dashboard/*` operational views (Leads, Pipeline, Customers, Calls, Tasks, Follow-Ups, Notifications, Reports) | Excludes Super Admin user/integration provisioning                       |
| **`CUSTOMER`**    | `/portal`          | `/portal`, `/portal/profile`, `/portal/notifications` only                                                               | Strictly isolated from internal CRM notes, call logs, and admin settings |

---

## 3. Implementation Rules

- **Split Responsive Login:** Maintain `AuthBrandPanel` + `LoginForm` (`lg:grid-cols-2`, stacked mobile-first below `lg`) inside `app/(auth)/layout.tsx`.
- **Schema Validation:** Bind `LoginForm` strictly via `react-hook-form` + `zod` schema in `lib/validations/auth.ts`.
- **Zero Dark Mode / Blue Legacy Buttons:** Primary CTAs use `<Button variant="lime">` (`bg-lime text-ink`); secondary actions use `outline` or `forest`.
- **Stage-2 Readiness:** Keep `authService.ts` abstracted cleanly from UI views so credential validation swaps from `mockStorage` to NextAuth / Prisma cleanly.

---

## 4. Verification Gate

```bash
pnpm run format && pnpm run verify
```
