### TAXBEAM CRM — DOCUMENTATION HUB & REFERENCE INDEX

![Docs](https://img.shields.io/badge/Docs-Master_Index-1B3B2B?style=for-the-badge&logo=readthedocs&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16.5.0-000000?style=for-the-badge&logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Design System](https://img.shields.io/badge/UI-TaxBEAM_Light_Green-D2EE39?style=for-the-badge&logo=sketch&logoColor=15180B)

Central directory indexing all engineering architecture guides, Product Requirements specifications, AI agent rules, and official Phase 1 PDF contracts for **Tax Beam CRM**.

**Client:** TAX BEAM (Phase 1 • 20–25 Days Target)  
**Service Provider:** InfoTechBrains CloudTech Private Limited ([infotechbrains.com](https://infotechbrains.com))

---

## 1. Documentation Directory Map

| Document                         | Audience                    | Purpose & Contents                                                                                   | Link                                                                                 |
| :------------------------------- | :-------------------------- | :--------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------- |
| **Root Overview**                | All Stakeholders & Devs     | Features, verified tech stack, quick start, project structure, responsive matrix & design tokens     | [`../README.md`](../README.md)                                                       |
| **System Architecture**          | Architects & Backend Devs   | C4 topology, SSR streaming pipeline, Zoom/RingCentral sequence, 7-layer diagram & RBAC flow          | [`../ARCHITECTURE.md`](../ARCHITECTURE.md)                                           |
| **Product Requirements (PRD)**   | PMs, UI & Backend Engineers | Complete Phase 1 SOW specification (Sections 1–4), 8-step user flow, deliverables & exclusions       | [`./TaxBEAM-PRD.md`](./TaxBEAM-PRD.md)                                               |
| **Tech Stack & Backend Cutover** | Full-Stack Engineers        | Verified frontend libraries, Stage-1 mock layer, Stage-2 Prisma/NextAuth/Calling & notification plan | [`./TaxBEAM-TechStack-And-Architecture.md`](./TaxBEAM-TechStack-And-Architecture.md) |
| **AI & Module Charter**          | Developers & AI Agents      | 11-route autonomous module matrix, UI primitives reuse mandate & verification gate                   | [`../AGENTS.md`](../AGENTS.md)                                                       |
| **Agent Governance Rules**       | Developers & AI Agents      | Layer boundaries (`max-lines: 1000`), SSR rules, mobile-first breakpoints & UI design tokens         | [`../.agents/rules/`](../.agents/rules/code-organization-standards.md)               |

---

## 2. Official Reference PDFs (Phase 1 Contracts)

| PDF Document                      | Scope Covered                                                                                                              | File                                                   |
| :-------------------------------- | :------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------- |
| **Official Scope of Work (SOW)**  | Approved Phase 1 modules (`2.1`–`2.7`), Roles (`3.1`–`3.3`), Branding/PWA (`4`), Deliverables, 60-day Support & Exclusions | [`TAX-BEAM-Phase1-SOW.pdf`](./TAX-BEAM-Phase1-SOW.pdf) |
| **End-to-End User Flow Overview** | Simple role-by-role walkthrough (Steps 1–8) and daily operational routine across Super Admin, Sales Exec & Customer        | [`TaxBEAM-Overview.pdf`](./TaxBEAM-Overview.pdf)       |

> [!IMPORTANT]
> Treat **Stage 1 (`NEXT_PUBLIC_DATA_MODE=mock`)** fixtures under `data/mock/` strictly as UI-first demonstration records until **Stage 2** connects live PostgreSQL, Prisma, NextAuth, Zoom Phone, and RingCentral APIs inside `services/` and `app/api/`.
