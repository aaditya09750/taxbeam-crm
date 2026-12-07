### TAXBEAM CRM — MOBILE-FIRST RESPONSIVE STANDARDS

<p>
  <img src="https://img.shields.io/badge/Strategy-Mobile_First-1B3B2B?style=for-the-badge" alt="Mobile First" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4.3.5-29523D?style=for-the-badge" alt="Tailwind CSS v4.3.5" />
  <img src="https://img.shields.io/badge/Breakpoints-Default_%E2%86%92_xl-D2EE39?style=for-the-badge" alt="Breakpoints Default to xl" />
</p>

Every view, drawer, modal, filter bar, and data table inside **TaxBEAM CRM** MUST scale progressively from mobile handsets (`<640px`) up to widescreen desktop workstations (`>=1280px`) with zero horizontal overflow.

---

## 1. Progressive Breakpoint Cascade

```mermaid
flowchart LR
    Base["Base Default (<640px)<br/>1-Col Stack, Slide Drawer,<br/>Mobile DataTable Cards, >=44px Tap"] --> SM["sm (>=640px)<br/>2-Col Grids, Inline Header CTAs,<br/>Compact Chips"]
    SM --> MD["md (>=768px)<br/>3-Col Filter Rows, Capsule Table View,<br/>540px Drawers"]
    MD --> LG["lg (>=1024px)<br/>Fixed Sidebar + 2-Col Auth Split,<br/>Multi-Lane Pipeline Kanban, 4-Col KPIs"]
    LG --> XL["xl (>=1280px)<br/>Full 5-Col KPIs & 6-Col Filters,<br/>max-w-[1440px] px-8"]
```

---

## 2. Breakpoint Behavior Contract

| Tier                  | Min Width | Shell & Navigation                                                                                       | Grids & KPIs                                                                                                                            | Tables & Modals                                                                                                                       |
| :-------------------- | :-------- | :------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ |
| **Base (Below `sm`)** | `<640px`  | Hamburger trigger -> slide-in mobile drawer (`uiStore`); bottom spacing clear of `ActiveCallFloatingBar` | Single column (`grid-cols-1`), full-width CTAs (`w-full sm:w-auto`), horizontal snap scroll (`overflow-x-auto scrollbar-none`) on pills | `<DataTable />` renders stacked cards (`renderMobileCard`); `min-h-11` (`44px`) touch targets; full-width bottom/centered `<Modal />` |
| **`sm:`**             | `640px`   | Compact brand header + user pill; `px-5` gutters (`Container`)                                           | 2-column form and KPI pairs (`grid-cols-1 sm:grid-cols-2`)                                                                              | Inline header actions (`flex-row`)                                                                                                    |
| **`md:`**             | `768px`   | Drawer expands (`md:w-[540px]`); wider horizontal header actions                                         | 3-column filter toolbar and summary grids                                                                                               | `<DataTable />` activates capsule `bg-surface-muted` table inside safe `overflow-x-auto` wrapper                                      |
| **`lg:`**             | `1024px`  | Persistent collapsible `CrmSidebar` anchored left (`lg:px-6` container); 50/50 split Auth layout         | 4-column KPI strip + 2-column `Dashboard` chart/stage cards; horizontal `Pipeline` columns                                              | Wide `lg`/`xl` modals for dense forms (`LeadFormModal`, `CreateTaskModal`)                                                            |
| **`xl:`**             | `1280px`  | `max-w-[var(--container-max)]` (`1440px`) with spacious `xl:px-8` gutters                                | Full 5-column KPI strip & multi-control filter bars                                                                                     | Multi-column detail split inside drawers and executive scorecard grids                                                                |

---

## 3. Non-Negotiable Responsive Guards

- **Never Fixed Desktop Widths First:** Always start responsive (`w-full lg:w-[420px]`), never `w-[420px]` without a fluid mobile baseline.
- **Flex & Grid Shrink Guard:** Add `min-w-0` on every flex/grid child wrapping long emails, company titles, phone numbers, or charts so Recharts and tables never stretch the viewport width.
- **Accessible Tap Targets:** Interactive buttons, tabs, filter pills, and switches maintain minimum `min-h-11` (`44px`) touch areas on touch breakpoints (see `Button.tsx`).
