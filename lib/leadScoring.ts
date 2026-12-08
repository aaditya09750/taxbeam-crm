import type { Lead } from "@/types";

const STAGE_WEIGHT_BY_KEY: Record<string, number> = {
  "stg-lead-new": 12,
  "new-lead": 12,
  "stg-lead-contacted": 22,
  contacted: 22,
  "stg-lead-qualified": 34,
  qualified: 34,
  "stg-lead-proposal": 44,
  "proposal-sent": 44,
  "stg-lead-converted": 50,
  converted: 50,
  won: 50,
  "stg-lead-lost": 0,
  lost: 0,
};

function resolveStageWeight(stageId: string, stageSlug?: string): number {
  if (stageSlug) {
    const normalized = stageSlug.trim().toLowerCase();
    if (normalized in STAGE_WEIGHT_BY_KEY) return STAGE_WEIGHT_BY_KEY[normalized];
    if (normalized.includes("won") || normalized.includes("convert")) return 50;
    if (normalized.includes("lost")) return 0;
    if (normalized.includes("proposal")) return 44;
    if (normalized.includes("qualif")) return 34;
    if (normalized.includes("contact")) return 22;
    if (normalized.includes("new")) return 12;
  }
  return STAGE_WEIGHT_BY_KEY[stageId] ?? 18;
}

export function calculateLeadScore(
  lead: Pick<Lead, "temperature" | "priority" | "stageId" | "email" | "phone" | "estimatedValueInr" | "lastCallAt">,
  stageSlug?: string,
): number {
  let score = resolveStageWeight(lead.stageId, stageSlug);
  if (lead.temperature === "HOT") score += 28;
  else if (lead.temperature === "WARM") score += 16;
  else score += 6;

  if (lead.priority === "HIGH") score += 12;
  else if (lead.priority === "MEDIUM") score += 7;
  else score += 3;

  if (lead.email) score += 4;
  if (lead.phone) score += 4;
  if ((lead.estimatedValueInr ?? 0) >= 40000) score += 5;
  if (lead.lastCallAt) score += 5;

  return Math.max(8, Math.min(99, score));
}
