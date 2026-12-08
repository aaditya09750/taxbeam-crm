import type { NextRequest } from "next/server";
import {
  ApiError,
  attachSessionCookie,
  checkRateLimit,
  errorJson,
  getClientIp,
  okJson,
  parseJsonBody,
} from "@/lib/server";
import { loginSchema } from "@/lib/validations";
import { authServerService } from "@/services/server";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`auth:login:${ip}`, 10, 60_000)) {
      throw new ApiError(429, "RATE_LIMITED", "Too many login attempts. Try again in a minute.");
    }

    const body = await parseJsonBody(req, loginSchema);
    const result = await authServerService.loginWithCredentials(body.email, body.password);
    const response = okJson(result.user);
    attachSessionCookie(response, result.token);
    return response;
  } catch (err) {
    return errorJson(err);
  }
}
