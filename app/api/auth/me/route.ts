import type { NextRequest } from "next/server";
import { errorJson, okJson, requireSession } from "@/lib/server";
import { authServerService } from "@/services/server";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const user = await authServerService.buildSessionUser(session);
    return okJson(user);
  } catch (err) {
    return errorJson(err);
  }
}
