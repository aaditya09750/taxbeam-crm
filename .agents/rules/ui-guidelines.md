### TAXBEAM CRM — LIGHT GREEN UI GUIDELINES

<p>
  <img src="https://img.shields.io/badge/Theme-TaxBEAM_Light_Green_UI-1B3B2B?style=for-the-badge" alt="TaxBEAM Light Green UI" />
  <img src="https://img.shields.io/badge/Accent-%23D2EE39_Electric_Lime-D2EE39?style=for-the-badge" alt="Electric Lime #D2EE39" />
  <img src="https://img.shields.io/badge/Font-Inter-29523D?style=for-the-badge" alt="Inter Font" />
  <img src="https://img.shields.io/badge/Emojis-Strictly_Banned-C83E43?style=for-the-badge" alt="Zero Emojis" />
</p>

All visual components in **TaxBEAM CRM** follow one design language: **Unified LMS operational clarity styled cleanly with the TaxBEAM Light Green palette** codified in `.agents/skills/taxbeam-ui/SKILL.md`.

---

## 1. Color & Contrast Rules (`app/globals.css`)

1. **Zero Dark Charcoal & Zero Legacy Blue:** Never re-introduce dark mode (`#0c0d0c`) or legacy blue (`#2563eb`). Use only Tailwind v4 `@theme` semantic tokens:
   - **Surfaces:** `bg-canvas` (`#f6f7f2`), `bg-shell` (`#eef1e8`), `bg-surface` (`#ffffff`), `bg-surface-muted` (`#eff3e7`), `bg-surface-hover` (`#f5f8ee`), `bg-surface-strong` (`#e4ead8`).
   - **Typography:** `text-ink` (`#15180b`), `text-ink-soft` (`#3a402d`), `text-muted` (`#68705b`), `text-subtle` (`#909882`).
   - **Borders:** `border-line` (`#e2e7d7`), `border-line-strong` (`#cdd5be`).
   - **Accents & Status:** `bg-lime` (`#d2ee39`), `bg-lime-hover` (`#dff65e`), `bg-lime-tint` (`#f4fad4`), `text-forest` (`#1b3b2b`), `text-positive` (`#15803d`), `text-danger` (`#c83e43`), `text-warning` (`#b45309`).
2. **WCAG Contrast Rule:** Never use electric lime `#d2ee39` as small text on `#ffffff` white surfaces. Use `#d2ee39` (`bg-lime`) strictly as a pill/button/dot fill paired with dark olive text (`text-ink`), and use `text-forest` (`#1b3b2b`) or `text-positive` (`#15803d`) for green foreground labels.

---

## 2. Typography & Visual Geometry

- **Font Family:** Clean `Inter` (`font-sans`, `cv02`/`cv03`/`cv04`/`cv11` stylistic alternates) with tight heading tracking and `.tabular-metrics` (`font-variant-numeric: tabular-nums`) on KPI figures, currency totals (`formatCurrencyInr`), and call durations.
- **Generous Light Radii:**
  - Cards: `rounded-[24px]` (`--radius-card: 1.5rem`) with hairline `border border-line` and `shadow-[var(--shadow-card)]`.
  - Modals & Drawers: `rounded-[26px]` (`--radius-modal: 1.625rem`) with `shadow-[var(--shadow-float)]`.
  - Filter Pills & Action Buttons: `rounded-full` (`--radius-pill`) with `7px` lime status indicators on active tabs/badges.

---

## 3. Mandatory Primitive Reuse & Strict Bans

> [!WARNING]
> **STRICT PROHIBITIONS:** Zero raw HTML `<select>`, zero bordered `<table>`, zero unstyled `<input>`, zero inline `<svg>` in page/module files, and zero Unicode emojis in any UI view, toast, table cell, or badge.

| Need                         | Official Reusable Component (`@/*`)                                                                                       |
| :--------------------------- | :------------------------------------------------------------------------------------------------------------------------ |
| **Buttons & Actions**        | `Button` (`variant`: `lime \| forest \| outline \| ghost \| danger`)                                                      |
| **Inputs & Validation**      | `Input`, `Textarea`, `Select` (dropdown menu with `useDismiss`), `Switch`, `FormField`                                    |
| **Status & Navigation Tabs** | `StatusBadge` (`lime \| forest \| positive \| warning \| danger \| neutral`), `SegmentTabs`, `SegmentedSwitch`            |
| **KPIs & Charts**            | `KpiCard`, `GreenTrendChart` (`components/ui/charts/GreenTrendChart.tsx`)                                                 |
| **Tables & Filters**         | `DataTable` (`renderMobileCard` + capsule header desktop table), `FilterBar`                                              |
| **Overlays & States**        | `Modal` (`sm \| md \| lg \| xl`), `Drawer`, `EmptyState`, `SkeletonLoader` / `ModuleSkeleton`, `Avatar`                   |
| **CRM Operational Blocks**   | `ClickToCallButton`, `CallNotesModal`, `ScheduleFollowUpModal`, `CreateTaskModal`, `ActivityTimeline`, `NotificationBell` |
