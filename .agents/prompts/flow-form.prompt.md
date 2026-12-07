---
description: Implement a schema-validated modal, drawer, or settings form in TaxBEAM CRM using Zod, React Hook Form, and official UI primitives.
---

### TAXBEAM CRM — ENTERPRISE FORM & ZOD VALIDATION PROMPT

Follow this contract whenever creating or modifying interactive forms (`LeadFormModal`, `CallNotesModal`, `CreateTaskModal`, `ScheduleFollowUpModal`, `SettingsContent`, or Portal profile forms):

---

## 1. Required Architecture & Imports

1. **Domain Validation Schema (`lib/validations/*`):** Define or extend explicit Zod schemas (`auth.ts`, `crm.ts`, `leads.ts`) and export inferred `type <Name>Values = z.infer<typeof ...>`.
2. **React Hook Form Binding:** Wire forms with `@hookform/resolvers/zod`. Never use untyped `any` objects.
3. **Dirty Form Guard:** Import `useDirtyWarning` from `@/hooks` cleanly for multi-field dialogs so users do not lose unsaved notes/inputs accidentally.
4. **Official Form Primitives (`@/components/ui`):**
   - Always use `<FormField />`, `<Input />`, `<Textarea />`, `<Select />`, `<Switch />`, and `<Button />`.
   - **Prohibited:** Zero raw HTML `<select>`, unstyled `<input>`, or inline `<svg>` elements.

---

## 2. Mobile-First Layout & Spacing Rules

- Stack form fields `grid-cols-1` below `sm` (`<640px`), scaling to `sm:grid-cols-2` where balanced.
- Render dense forms inside `<Modal size="lg">` (or `xl`) with crisp sage hairline separators (`border-line`), generous `rounded-[26px]` geometry, and `w-full sm:w-auto` submit buttons (`min-h-11` tap target).
- Trigger domain mutations through `hooks/data/useCrmData.ts` (never call `localStorage` inside form components) and surface feedback using `lib/toast.ts` (`sonner`).

---

## 3. Verification Gate

```bash
pnpm run format && pnpm run verify
```
