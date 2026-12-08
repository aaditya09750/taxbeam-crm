import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { catalogServerService } from "@/services/server";

const viewSchema = z.object({
  name: z.string().trim().min(2),
  quickFilter: z.string(),
  stageFilter: z.string(),
  sourceFilter: z.string(),
  temperatureFilter: z.string(),
});

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "leads");
    const views = await catalogServerService.listSavedViews(session);
    return okJson(views);
  } catch (err) {
    return errorJson(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "leads");
    const body = await parseJsonBody(req, viewSchema);
    const created = await catalogServerService.saveView(session, body);
    return okJson(created, 201);
  } catch (err) {
    return errorJson(err);
  }
}
