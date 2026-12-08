import fs from "node:fs";
import path from "node:path";

/**
 * Loads .env key-value pairs cleanly when running outside Next.js runtime.
 */
export function loadLocalEnv(): void {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

export interface TestContext {
  baseUrl: string;
  cronSecret: string;
  runTag: string;
  createdLeadIds: string[];
  createdCustomerIds: string[];
  createdUserIds: string[];
  createdCallIds: string[];
  createdTaskIds: string[];
  createdFollowUpIds: string[];
  createdStageIds: string[];
  createdCategoryIds: string[];
  createdServiceIds: string[];
  createdSourceIds: string[];
  createdSubSourceIds: string[];
  createdSavedViewIds: string[];
  createdLeadCodes: string[];
  createdCustomerEmails: string[];
  startedAt: Date;
}

export function createTestContext(): TestContext {
  loadLocalEnv();
  return {
    baseUrl: (process.env.VERIFY_BASE_URL || "http://127.0.0.1:3000").replace(/\/+$/, ""),
    cronSecret: process.env.CRON_SECRET || "",
    runTag: `E2E_${Date.now().toString(36).toUpperCase()}`,
    createdLeadIds: [],
    createdCustomerIds: [],
    createdUserIds: [],
    createdCallIds: [],
    createdTaskIds: [],
    createdFollowUpIds: [],
    createdStageIds: [],
    createdCategoryIds: [],
    createdServiceIds: [],
    createdSourceIds: [],
    createdSubSourceIds: [],
    createdSavedViewIds: [],
    createdLeadCodes: [],
    createdCustomerEmails: [],
    startedAt: new Date(),
  };
}
