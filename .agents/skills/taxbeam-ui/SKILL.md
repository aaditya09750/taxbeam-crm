---
name: taxbeam-ui
description: Enforce the TaxBEAM CRM Light Green Design System, Tailwind v4 tokens, Mobile-First breakpoints, and official reusable UI/CRM primitives across all workspace pages and components.
---

### TAXBEAM CRM — LIGHT GREEN DESIGN SYSTEM SKILL

<p>
  <img src="https://img.shields.io/badge/Visual_Style-TaxBEAM_Light_Green-1B3B2B?style=for-the-badge" alt="TaxBEAM Light Green" />
  <img src="https://img.shields.io/badge/Tailwind-v4.3.5_%40theme-29523D?style=for-the-badge" alt="Tailwind v4.3.5" />
  <img src="https://img.shields.io/badge/Primary_Accent-%23D2EE39-D2EE39?style=for-the-badge" alt="Electric Lime" />
  <img src="https://img.shields.io/badge/Layout-Unified_LMS_Flows-15180B?style=for-the-badge" alt="Unified LMS Flows" />
</p>

Authoritative visual reference for building pages, cards, tables, modals, drawers, and responsive views in **TaxBEAM CRM**. Preserves Unified LMS operational clarity while applying a crisp, high-contrast **TaxBEAM Light Green UI** aesthetic.

> [!IMPORTANT]
> Never invent ad-hoc CSS files, raw hex codes, or dark charcoal backgrounds. Consume tokens from `app/globals.css` and reusable primitives from `@/components/ui`, `@/components/shared`, and `@/components/layout`.

---

## 1. Color & Semantic Token Dictionary (`app/globals.css`)

| Semantic Token           | Hex / Value | Role & Contrast Rule                                                            |
| :----------------------- | :---------- | :------------------------------------------------------------------------------ |
| `--color-canvas`         | `#f6f7f2`   | Primary warm ivory-sage page canvas                                             |
| `--color-shell`          | `#eef1e8`   | Sidebar rail & top navigation shell surface                                     |
| `--color-surface`        | `#ffffff`   | Crisp elevated card, table & modal background                                   |
| `--color-surface-muted`  | `#eff3e7`   | Capsule `DataTable` headers, pill wells & soft chips                            |
| `--color-surface-hover`  | `#f5f8ee`   | Row & interactive button hover state                                            |
| `--color-surface-strong` | `#e4ead8`   | Pressed states & subtle divider highlights                                      |
| `--color-ink`            | `#15180b`   | Deep olive-black primary headlines & lime-button label text                     |
| `--color-ink-soft`       | `#3a402d`   | Body paragraphs, form labels & secondary headings                               |
| `--color-muted`          | `#68705b`   | Captions, table column labels & placeholders                                    |
| `--color-subtle`         | `#909882`   | De-emphasized metadata & disabled icons                                         |
| `--color-line`           | `#e2e7d7`   | Default `1px` sage hairline card & divider border                               |
| `--color-line-strong`    | `#cdd5be`   | Input outlines, hovered card rims & secondary button borders                    |
| `--color-lime`           | `#d2ee39`   | Primary CTA fill, active pill fill & status dots (always pair with `text-ink`)  |
| `--color-lime-hover`     | `#dff65e`   | Hover glow state on `lime` buttons                                              |
| `--color-lime-ring`      | `#a7bb59`   | Focus ring (`:focus-visible`) & active card accent border                       |
| `--color-lime-tint`      | `#f4fad4`   | Highlighted `KpiCard` & selected chip surface                                   |
| `--color-forest`         | `#1b3b2b`   | High-contrast dark pine fill (`forest` buttons), headings & green text on white |
| `--color-forest-soft`    | `#29523d`   | Hover surface for `forest` CTAs                                                 |
| `--color-positive`       | `#15803d`   | Completed, qualified, won & connected status foreground (`#dcfce7` soft bg)     |
| `--color-danger`         | `#c83e43`   | Overdue, missed call, failed & delete actions (`#fdeaea` soft bg)               |
| `--color-warning`        | `#b45309`   | Pending follow-ups & due-today SLA warnings (`#fef3c7` soft bg)                 |

---

## 2. Typography, Radii & Elevation

- **Font Stack:** `var(--font-inter), "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif` with OpenType features `"cv02", "cv03", "cv04", "cv11"`.
- **Tabular Metrics:** Always add `.tabular-metrics` on KPI figures, INR totals (`formatCurrencyInr`), timer counters, and call durations.
- **Radii Tokens:**
  - `--radius-pill: 9999px` — capsule buttons, active navigation items, filter tabs, `StatusBadge`.
  - `--radius-card: 1.5rem` (`24px`) — summary panels, `KpiCard`, `FilterBar`, `DataTable` shell.
  - `--radius-modal: 1.625rem` (`26px`) — `Modal` and `Drawer` sheets.
  - `--radius-input: 0.8125rem` (`13px`) — `Input`, `Textarea`, `Select`.
- **Master Container (`@/components/layout/Container`):**
  ```tsx
  <Container className="space-y-6">...</Container>
  // Resolves to: mx-auto w-full max-w-[var(--container-max)] px-3 sm:px-5 lg:px-6 xl:px-8
  ```

---

## 3. Verified Component Recipes

### Recipe 1: Capsule Action Buttons (`Button`)

```tsx
import { Button } from "@/components/ui";

<Button variant="lime" size="md">
  Add New Lead
</Button>
<Button variant="forest" size="sm">
  Convert to Customer
</Button>
<Button variant="outline" size="sm">
  Export CSV
</Button>
```

### Recipe 2: KPI Metric Cards (`KpiCard`)

```tsx
import { KpiCard } from "@/components/ui";

<KpiCard label="Qualified Leads" value={42} hint="+14% vs last week" icon="users" accent="lime" active />;
```

### Recipe 3: Filter Toolbar + Custom Select (`FilterBar` & `Select`)

```tsx
import { FilterBar, SegmentTabs, Select } from "@/components/ui";

<FilterBar
  searchValue={query}
  onSearchChange={setQuery}
  searchPlaceholder="Search by name, company, email, phone..."
  onReset={resetFilters}
  quickTabs={<SegmentTabs options={quickOptions} value={quickFilter} onChange={setQuickFilter} />}
  filters={<Select options={stageOptions} value={stageFilter} onChange={setStageFilter} pill />}
/>;
```

### Recipe 4: Responsive Data Table (`DataTable`)

Desktop (`md+`) displays a rounded capsule `bg-surface-muted` header row; mobile (`<md`) switches seamlessly to `renderMobileCard`:

```tsx
import { DataTable, StatusBadge } from "@/components/ui";

<DataTable
  data={filteredRows}
  columns={columns}
  getRowKey={(row) => row.id}
  onRowClick={openDrawer}
  renderMobileCard={(row) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-ink">{row.name}</span>
        <StatusBadge label={row.stageLabel} tone="lime" />
      </div>
      <p className="text-xs text-muted">{row.company}</p>
    </div>
  )}
/>;
```

### Recipe 5: Modals & Slide-Over Drawers (`Modal` & `Drawer`)

```tsx
import { Drawer, Modal } from "@/components/ui";

<Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Lead" size="lg">
  {/* React Hook Form + FormField controls */}
</Modal>

<Drawer open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.name ?? ""} subtitle={selected?.company}>
  {/* ActivityTimeline + ClickToCallButton */}
</Drawer>
```

---

## 4. Mobile-First Responsive Checklist

- [ ] Base layout (`<640px`, no Tailwind prefix) stacks cleanly in `grid-cols-1` with zero horizontal overflow.
- [ ] All flex/grid children handling text, tables, or Recharts include `min-w-0`.
- [ ] Primary mobile actions use `w-full sm:w-auto` with `min-h-11` (`44px`) touch targets.
- [ ] Multi-option tabs (`SegmentTabs`) horizontally snap-scroll cleanly with `overflow-x-auto scrollbar-none`.
- [ ] No raw HTML `<select>`, no inline `<svg>` inside module files, and zero Unicode emojis in UI chrome.
