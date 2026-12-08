import type { NextRequest } from "next/server";
import { z } from "zod";
import { DEFAULT_BRAND_SETTINGS } from "@/constants";
import { errorJson, okJson, parseJsonBody, requireRoles, requireSession } from "@/lib/server";
import { userSettingsServerService } from "@/services/server";

const updateBrandSchema = z.object({
  companyName: z.string().trim().min(2),
  portalSubtitle: z.string().trim().min(2),
  customDomain: z.string().trim().min(3),
  logoUrl: z.string().trim().optional(),
  primaryAccentHex: z.string().trim().optional(),
  pwaEnabled: z.boolean(),
});

export async function GET() {
  try {
    const brand = await userSettingsServerService.getBranding();
    return okJson(brand);
  } catch (err) {
    return errorJson(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireSession(req);
    requireRoles(session, ["SUPER_ADMIN"]);
    const body = await parseJsonBody(req, updateBrandSchema);
    const saved = await userSettingsServerService.saveBranding({
      companyName: body.companyName,
      portalSubtitle: body.portalSubtitle,
      customDomain: body.customDomain,
      pwaEnabled: body.pwaEnabled,
      logoUrl: body.logoUrl || DEFAULT_BRAND_SETTINGS.logoUrl,
      primaryAccentHex: body.primaryAccentHex || DEFAULT_BRAND_SETTINGS.primaryAccentHex,
    });
    return okJson(saved);
  } catch (err) {
    return errorJson(err);
  }
}
