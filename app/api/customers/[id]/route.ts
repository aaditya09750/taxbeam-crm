import type { NextRequest } from "next/server";
import { ApiError, errorJson, okJson, requireCrmStaff, requireSession } from "@/lib/server";
import { customerPortalServerService, leadServerService } from "@/services/server";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession(req);
    requireCrmStaff(session, "customers");
    const { id } = await params;
    const customer = await customerPortalServerService.getCustomerById(session, id);
    if (!customer) throw new ApiError(404, "NOT_FOUND", "Customer not found.");
    const activities = await leadServerService.listActivities("CUSTOMER", customer.id);
    return okJson({ customer, activities });
  } catch (err) {
    return errorJson(err);
  }
}
