### TAXBEAM CRM — MASTER PRODUCT REQUIREMENTS DOCUMENT (PRD) • PHASE 1

![Phase](https://img.shields.io/badge/Phase-1_SOW_Aligned-1B3B2B?style=for-the-badge&logo=blueprint&logoColor=white)
![Timeline](https://img.shields.io/badge/Timeline-20--25_Days-D2EE39?style=for-the-badge&logo=clockify&logoColor=15180B)
![Roles](https://img.shields.io/badge/Roles-Admin_%7C_Exec_%7C_Customer-15803D?style=for-the-badge&logo=shield&logoColor=white)
![PWA](https://img.shields.io/badge/Installable-PWA_Included-000000?style=for-the-badge&logo=pwa&logoColor=white)

Authoritative functional specification for the **Tax Beam CRM & Sales Management Platform** derived directly from [TAX-BEAM-Phase1-SOW.pdf](./TAX-BEAM-Phase1-SOW.pdf) and [TaxBEAM-Overview.pdf](./TaxBEAM-Overview.pdf).

**Client:** TAX BEAM  
**Service Provider:** InfoTechBrains CloudTech Private Limited ([infotechbrains.com](https://infotechbrains.com))  
**Target Delivery:** 20–22 Days Launch Target (`20–25 Days` Estimated Duration) • **60-Day** Post-Deployment Defect Support

---

## 1. Executive Summary & Product Vision

**Tax Beam CRM** unifies lead acquisition, sales executive calling, task deadlines, follow-up reminders, configurable pipeline stages, executive scorecards, and a strictly isolated **Customer Portal** inside one responsive web application (installable as a lightweight PWA on laptops and mobile devices) deployed under Tax Beam's custom domain and branding.

> [!NOTE]
> **No Marketing Landing Page in Phase 1:** Unlike public e-learning/marketing applications, Phase 1 opens directly at the branded **Login Screen** (`/login` via root `/` redirect) and routes each authenticated user straight into their role-scoped workspace (`/dashboard` or `/portal`).

---

## 2. User Roles & Access Matrix (SOW Section 3)

| Feature / Resource            | Super Administrator (`SUPER_ADMIN`)                                               | Sales Executive (`SALES_EXECUTIVE`)                               | Customer Portal (`CUSTOMER`)                   |
| :---------------------------- | :-------------------------------------------------------------------------------- | :---------------------------------------------------------------- | :--------------------------------------------- |
| **Leads & Pipeline**          | Full CRUD, assign/reassign owners, customize pipeline stages                      | View/update assigned leads, progress pipeline stages              | **No Access**                                  |
| **Customer Records**          | View/manage all converted customer records & portal status                        | View/update assigned customer records                             | View **own** personal & business profile only  |
| **Calls, Notes & Recordings** | Team-wide Zoom Phone / RingCentral call logs, notes & recordings                  | Click-to-Call from profiles, log call outcomes & own call history | **Strictly Hidden (Never Exposed)**            |
| **Tasks & Follow-Ups**        | Create, assign & monitor individual and team-wide overdue queues                  | Manage assigned tasks, schedule follow-ups, receive alerts        | **Strictly Hidden (Never Exposed)**            |
| **Notifications**             | Lead assignment, stage updates, team overdue & call alerts (in-app + email)       | Personal task/follow-up/stage alerts (in-app + email)             | Customer-facing status & progress updates only |
| **Settings & Reports**        | Users/roles, Pipeline Stage Builder, Calling integrations, Branding, Full reports | Personal activity dashboard & daily reminders                     | **No Access**                                  |

> [!IMPORTANT]
> **Customer Privacy Wall Mandate (SOW Sec 3.3):** Customer Portal APIs and Server Components MUST enforce strict field-level projection (`CustomerPortalOverview`), guaranteeing internal sales notes, call logs/recordings, internal executive tasks, and administrative settings are **never serialized** into Customer responses.

---

## 3. End-to-End 8-Step Operational Flow

```mermaid
flowchart LR
    S1["1. Admin Setup<br/>Team, Stages & Zoom/RC"] --> S2["2. Lead Capture<br/>Entry & Assignment"]
    S2 --> S3["3. Click-to-Call<br/>Zoom Phone / RingCentral"]
    S3 --> S4["4. Follow-Ups & Tasks<br/>In-App + Email Alerts"]
    S4 --> S5["5. Pipeline Move<br/>Stage History & Alerts"]
    S5 --> S6["6. Lead -> Customer<br/>Seamless Carry-Over"]
    S6 --> S7["7. Customer Portal<br/>Privacy-Isolated Status"]
    S5 --> S8["8. Dashboards & Reports<br/>Exec + Boss Scorecards"]
```

1. **System Setup (Super Admin):** Configures Tax Beam branding, creates Sales Executives, defines custom Lead & Customer stages, and connects paid **Zoom Phone** & **RingCentral** accounts.
2. **Lead Entry & Assignment:** Captures contact, business/tax service requirement, source, priority, and assigns an executive (triggering immediate notification).
3. **Click-to-Call & Notes:** Sales Executive triggers Zoom Phone / RingCentral click-to-call directly from the Lead or Customer profile; call status, duration, recording (if provider-supported), and outcome remarks append to the timeline.
4. **Follow-Ups & Tasks:** Executive/Admin schedules dated follow-ups and linked priority tasks with in-app bell and email reminders; missed deadlines escalate cleanly as **Overdue**.
5. **Sales Pipeline & Stage Notifications:** Moving stages updates audit history and notifies relevant team members in-app and via email.
6. **Lead → Customer Conversion:** Qualified leads convert atomically into Customer records carrying full contact details, timeline, tasks, and follow-ups, with optional Customer Portal access activation.
7. **Private Customer Portal:** Clients log in on mobile/desktop to view their verified business profile, customer-facing service progress milestones, and official status notifications.
8. **Dashboards & Reporting:** Executives monitor daily queues and calling activity; Super Administrators monitor stage distribution, overdue counts, calling summaries, and executive scorecards.

---

## 4. Functional Module Specifications (SOW Section 2 & 4)

### 4.1 Lead Management (`SOW 2.1` — `/dashboard/leads`)

- Create, update, search, and filter leads across stage, source (`Website`, `Referral`, `Outbound Call`, `Partner`, `Email`, `Other`), priority (`High`, `Medium`, `Low`), and executive owner.
- Track business details, tax service category (`GST`, `Incorporation`, `ITR`, `Retainer`, `TDS`), estimated value, and complete chronological `ActivityTimeline`.
- Convert qualified leads into official Customer records without losing prior communications.

### 4.2 Calls Management & Zoom / RingCentral (`SOW 2.2 & 2.3` — `/dashboard/calls`)

- Authorize **Zoom Phone** and **RingCentral** user/company accounts inside Settings (`CallingIntegrationsTab`).
- Trigger Click-to-Call from Leads, Customers, Pipeline cards, and Follow-Up queues using persistent `dialerStore` + `ActiveCallFloatingBar`.
- Associate synced status, duration, recordings (where provider API & client subscription allow), outcome tags, and post-call notes to either `LEAD` or `CUSTOMER`.
- _Dependency Constraint:_ Live telephony capabilities depend on client's active paid Zoom Phone / RingCentral subscriptions, API permissions, and provider limitations.

### 4.3 Task Management (`SOW 2.4` — `/dashboard/tasks`)

- Create and assign tasks linked polymorphically to Leads or Customers with `HIGH`/`MEDIUM`/`LOW` priority, deadlines, and descriptions.
- Track `PENDING`, `IN_PROGRESS`, `COMPLETED`, and automated `OVERDUE` status across personal and Super Admin team views.

### 4.4 Follow-Up Management & Notifications (`SOW 2.5` — `/dashboard/follow-ups`, `/notifications`)

- Configure scheduled callback dates/times with remarks and channel hints (`CALL`, `EMAIL`, `MEETING`).
- Surface centralized upcoming and overdue queues paired with **In-App Notification Bell** and **Email Notifications**.

### 4.5 Configurable Sales Pipeline & Stage Alerts (`SOW 2.6` — `/dashboard/pipeline`, `/settings`)

- Provide Super Admin Pipeline Stage Builder (`LEAD` stages and `CUSTOMER` milestone stages: add, rename, reorder, toggle notifications).
- Maintain immutable stage transition history (`fromStage`, `toStage`, actor, timestamp) and notify stakeholders automatically.

### 4.6 Dashboards & Reporting (`SOW 2.7` — `/dashboard`, `/dashboard/reports`)

- Deliver real-time counts: total leads, converted customers, stage-wise distribution, assigned queues, upcoming/overdue follow-ups, pending/completed tasks, calling activity summary, and Sales Executive-wise activity table + CSV export.

### 4.7 Branding, PWA & Deployment (`SOW 4`)

- Custom domain/subdomain hosting with Tax Beam logo, TaxBEAM Light Green theme (`#D2EE39` + `#1B3B2B`), responsive layout across `< sm` / `sm` / `md` / `lg` / `xl`, SSL configuration, production setup, basic database backup configuration, and installable PWA manifest.

---

## 5. UI Design & Responsive Standards

Tax Beam pairs **Unified LMS's proven sidebar/filter/KPI/table navigation workflow** with a custom **TaxBEAM Light Green visual system**:

- Bright ivory-mint light canvas (`#F6F7F2`), crisp white rounded cards (`24px`), signature `#D2EE39` lime pills paired with deep `#15180B` olive ink, glowing `7px` active indicator dots, capsule-header `<DataTable />` rows on `md+`, and stacked mobile cards below `md` with `>= 44px` touch targets.

---

## 6. Phase 1 Deliverables, Support & Exclusions

| Included in Phase 1                                                                   | Excluded / Separate Quote / Phase 2                                             |
| :------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------ |
| Branded CRM + installable PWA + SSL & basic DB backups                                | Hosting, server & domain charges                                                |
| Lead, Customer, Pipeline, Task & Follow-Up modules                                    | Zoom Phone & RingCentral subscriptions, calling minutes & third-party API fees  |
| Zoom Phone & RingCentral click-to-call, call logs & recordings (provider-supported)   | SMS & WhatsApp notification integrations                                        |
| In-app + email notifications, role dashboards & Executive reports                     | Native Google Play / Apple App Store builds (PWA included instead)              |
| Super Admin, Sales Exec & Customer Portal + user training + **60-day defect support** | Extensive historical data migration, tax-filing engines, or Phase 2 automations |
