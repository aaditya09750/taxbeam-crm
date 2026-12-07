### TAXBEAM CRM — ENTERPRISE DOCUMENTATION STANDARDS

<p>
  <img src="https://img.shields.io/badge/Format-GitHub_Flavored_Markdown-1B3B2B?style=for-the-badge" alt="GFM" />
  <img src="https://img.shields.io/badge/Diagrams-Mermaid_11-29523D?style=for-the-badge" alt="Mermaid" />
  <img src="https://img.shields.io/badge/Formatter-Prettier-D2EE39?style=for-the-badge" alt="Prettier" />
  <img src="https://img.shields.io/badge/Client-TAX_BEAM_(Phase_1)-15180B?style=for-the-badge" alt="TAX BEAM Phase 1" />
</p>

Mandatory style, structural, and technical accuracy guidelines governing all Markdown documentation (`README.md`, `ARCHITECTURE.md`, `AGENTS.md`, `docs/*`, `.agents/*`, and changelogs) in **TaxBEAM CRM** — delivered by **InfoTechBrains CloudTech Private Limited** for **TAX BEAM**.

---

## 1. Visual Hierarchy & Header Branding

1. **Level 3 Top Banner**: Begin top-level project and governance documents with a concise H3 banner using all-caps or title formatting separated by an em-dash:
   ```markdown
   ### TAXBEAM CRM — <DOCUMENT SUBJECT>
   ```
2. **Shields.io Badges**: Immediately follow the title with a `for-the-badge` `<p>` strip (`style=for-the-badge`) summarizing framework versions, compliance tiers, or quality gates using the TaxBEAM Light Green hex palette (`1B3B2B`, `29523D`, `D2EE39`, `15803D`, `15180B`).
3. **Section Progression**: Separate top-level sections with horizontal rules (`---`). Number top-level sections cleanly (`## 1.`, `## 2.`) for technical specifications, playbooks, and governance rules.

---

## 2. Typography & Concise Technical Prose

- **Strict Active Voice**: Lead lists with bold functional summaries before the colon or em-dash:
  - _Example:_ `- **Server-First Pages:** Keep route entrypoints thin and isolate client hooks in *Content.tsx.`
- **Zero Fluff**: Explain **why** a constraint exists and **what** engineers must do — avoid conversational filler.
- **No Unverified Claims**: Only reference verified paths (`app/`, `components/`, `services/`), package versions from `package.json`, and CSS variables from `app/globals.css`. Mark Stage-2 capabilities explicitly as planned.

---

## 3. Diagrams, Tables & Alert Callouts

- **Mermaid First**: Replace multi-paragraph pipeline descriptions with Mermaid `flowchart TD`, `flowchart LR`, or `sequenceDiagram` blocks. Avoid HTML tags inside node labels; wrap special characters in double quotes.
- **Aligned GFM Tables**: Use aligned Markdown tables (`:---`) for stacks, breakpoints, permissions, scripts, and SOW traceability matrices.
- **GitHub Alerts**: Highlight hard constraints using native callouts (`> [!NOTE]`, `> [!IMPORTANT]`, `> [!WARNING]`) — never nest alerts or stack them consecutively.

---

## 4. Mandatory Documentation Verification

Before finalizing any documentation update, run Prettier formatting and repository verification:

```bash
pnpm run format && pnpm run format:check
```

Ensure zero formatting drift across root `*.md`, `docs/*.md`, `.agents/**/*.md`, and `.github/*.md`.
