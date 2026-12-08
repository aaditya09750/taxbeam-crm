import type { NextRequest } from "next/server";
import { ApiError, checkRateLimit, errorJson, getClientIp, okJson, parseJsonBody } from "@/lib/server";
import { forgotPasswordSchema } from "@/lib/validations";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`auth:forgot:${ip}`, 5, 60_000)) {
      throw new ApiError(429, "RATE_LIMITED", "Too many reset requests. Please try again shortly.");
    }

    await parseJsonBody(req, forgotPasswordSchema);
    return okJson({
      message: "If an account exists for that email address, reset instructions have been queued.",
    });
  } catch (err) {
    return errorJson(err);
  }
}
