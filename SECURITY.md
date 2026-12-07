### TAXBEAM CRM — SECURITY POLICY

<p>
  <img src="https://img.shields.io/badge/Security-Hardened-1B3B2B?style=for-the-badge" alt="Security Hardened" />
  <img src="https://img.shields.io/badge/Data_Protection-Tax_Compliance-15803D?style=for-the-badge" alt="Tax Compliance" />
  <img src="https://img.shields.io/badge/Secrets-Zero_Committed-15180B?style=for-the-badge" alt="Zero Committed Secrets" />
</p>

**InfoTechBrains CloudTech Private Limited** treats application security, client tax-record confidentiality, and access-control integrity as top-priority engineering requirements across **TaxBEAM CRM**.

---

## 1. Supported Versions

| Version     | Release Line                  | Security Support | Notes                                                                     |
| :---------- | :---------------------------- | :--------------- | :------------------------------------------------------------------------ |
| **`1.0.x`** | Phase 1 Enterprise Foundation | Active Support   | Receives all security patches, dependency updates, and Next.js advisories |
| **`0.1.x`** | Initial Scaffold Baseline     | Superseded       | Upgrade to `1.0.x`                                                        |

---

## 2. Reporting a Vulnerability

> [!WARNING]
> **Do not disclose security vulnerabilities in public GitHub issues, pull requests, or shared chat channels.**

If you identify a potential vulnerability involving authentication, session handling, client tax-record exposure, SSR data leakage, or third-party dependencies, please report it responsibly through private channels:

1. **Direct Escalation:** Email `security@infotechbrains.com` with subject `[SECURITY] TaxBEAM CRM — <Brief Summary>`.
2. **Required Details:**
   - Affected route, component, or package version.
   - Step-by-step reproduction instructions or sanitized payload.
   - Potential impact assessment (confidentiality, integrity, availability).
3. **Response Timeline:**

| Milestone               | Target SLA                        | Action                                              |
| :---------------------- | :-------------------------------- | :-------------------------------------------------- |
| **Acknowledgment**      | Within 24 hours                   | Confirmation receipt & internal ticket assignment   |
| **Triage & Assessment** | Within 48 hours                   | Severity scoring & root-cause verification          |
| **Remediation Patch**   | Critical: 72 hours / High: 7 days | Coordinated fix, verification, and release advisory |

---

## 3. Security Architecture Controls

- **Request Boundary (`proxy.ts`):** Uses Next.js 16 `proxy.ts` edge boundary for centralized route guarding, role separation (`/dashboard` Staff/Admin vs. `/portal` Client), and session validation before SSR page execution.
- **Zero-`any` Input Validation:** All client form inputs and route query parameters use strict `zod` schemas combined with `@typescript-eslint/no-explicit-any: "error"` to eliminate unsafe payload coercion.
- **Strict Environment Isolation:** Database URLs, signing secrets, webhook tokens, and integration keys must live strictly in `.env.local` or deployment secret managers — never committed to source files, artifacts, or documentation.
- **Automated Static Guardrails:** Continuous integration runs `eslint .`, `tsc --noEmit`, and `next build` on every pull request to prevent insecure patterns and unverified code paths from shipping.
- **Client-Server Separation:** Privileged mutations, database clients (Stage 2), and sensitive business rules remain strictly server-side (`"use server"` / API Route Handlers) and are never leaked into `"use client"` bundles.

---

<p align="center">
  <em>Security Governance by <strong>InfoTechBrains CloudTech Private Limited</strong> for <strong>TAX BEAM — Phase 1</strong>.</em>
</p>
