import type { Lead } from "@/types";

const STAGE_WEIGHT: Record<string, number> = {
  "stg-lead-new": 12,
  "stg-lead-contacted": 22,
  "stg-lead-qualified": 34,
  "stg-lead-proposal": 44,
  "stg-lead-converted": 50,
  "stg-lead-lost": 0,
};

export function calculateLeadScore(
  lead: Pick<Lead, "temperature" | "priority" | "stageId" | "email" | "phone" | "estimatedValueInr" | "lastCallAt">,
): number {
  let score = STAGE_WEIGHT[lead.stageId] ?? 18;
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
