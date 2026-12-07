---
description: Build or refine reusable TaxBEAM Light Green primitives inside components/ui/ or shared CRM blocks inside components/shared/.
---

### TAXBEAM CRM — REUSABLE UI COMPONENT RECIPE PROMPT

Use this prompt strictly when modifying shared primitives in `components/ui/`, `components/shared/`, or `components/layout/`.

---

## 1. Authoritative Design Contract

1. Inspect `.agents/skills/taxbeam-ui/SKILL.md` and `app/globals.css`.
2. Reuse existing utilities (`cn` from `@/lib`, hooks from `@/hooks` such as `useDismiss`, `useBodyScrollLock`, icons from `@/components/ui/Icon`).

---

## 2. Component Crafting Checklist

- **Design Tokens Only:** Reference `@theme` utilities (`bg-canvas`, `bg-surface`, `bg-surface-muted`, `bg-lime`, `text-ink`, `text-forest`, `text-muted`, `border-line`, `shadow-[var(--shadow-card)]`) — zero raw hex codes or dark `#0c0d0c` cards.
- **Accessible Interactive Controls:**
  - Minimum `min-h-11` (`44px`) touch targets on mobile buttons, toggles, and dropdown triggers.
  - Keyboard Escape + outside-click dismissal via `useDismiss` on popovers, dropdowns, modals, and drawers.
  - Lock background viewport scroll cleanly with `useBodyScrollLock` when modals or slide-over drawers are open.
  - Clear `:focus-visible` outlines using `--color-lime-ring` (`#a7bb59`).
- **Typed Props:** Zero `any` (`@typescript-eslint/no-explicit-any: "error"`). Support optional `className` merging via `cn(...)` cleanly.
- **Re-Export Discipline:** Export every public symbol cleanly from `components/ui/index.ts` or `components/shared/index.ts`.

---

## 3. Verification Gate

```bash
pnpm run format && pnpm run verify
```
