import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Stage-1 Next.js 16 Edge Proxy pass-through preserving clean static/API handling.
 * In Stage 2 (NextAuth + PostgreSQL), enforce token role validation for SUPER_ADMIN, SALES_EXECUTIVE, and CUSTOMER here.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/icons") ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/sw.js"
  ) {
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
