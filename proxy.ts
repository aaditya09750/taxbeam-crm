import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/server/session";

const IS_API_MODE = process.env.NEXT_PUBLIC_DATA_MODE === "api";

export async function proxy(request: NextRequest) {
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

  if (!IS_API_MODE) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);
  const isAuthPage = pathname === "/login" || pathname === "/forgot-password";
  const isCrmRoute = pathname.startsWith("/dashboard");
  const isPortalRoute = pathname.startsWith("/portal");

  if (!session && (isCrmRoute || isPortalRoute)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (session && isAuthPage) {
    return NextResponse.redirect(
      new URL(session.role === "CUSTOMER" ? "/portal" : "/dashboard", request.url),
    );
  }

  if (session?.role === "CUSTOMER" && isCrmRoute) {
    return NextResponse.redirect(new URL("/portal", request.url));
  }

  if (
    session?.role === "SALES_EXECUTIVE" &&
    (pathname.startsWith("/dashboard/settings") || pathname.startsWith("/dashboard/users"))
  ) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
