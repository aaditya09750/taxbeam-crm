import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorJson, okJson, parseJsonBody, requireCrmStaff, requireSession } from "@/lib/server";
import { leadFormSchema } from "@/lib/validations";
import { leadServerService } from "@/services/server";

const importSchema = z.object({
  rows: z.array(leadFormSchema).min(1).max(200),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "leads");
    const body = await parseJsonBody(req, importSchema);
    const count = await leadServerService.importRows(session, body.rows);
    return okJson({ importedCount: count }, 201);
  } catch (err) {
    return errorJson(err);
  }
}
