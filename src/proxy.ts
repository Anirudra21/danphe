import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

/**
 * Guards /admin pages (Next 16 "proxy" convention) and /api/admin routes. Fast edge checks only
 * (JWT validity + coarse role gate); the authoritative active/role check
 * against the database happens inside every API route and server page.
 */

const PUBLIC_ADMIN_PATHS = [
  "/admin/login",
  "/admin/forgot-password",
  "/admin/reset-password",
];

const SUPER_ADMIN_ONLY_PAGES = ["/admin/users", "/admin/settings", "/admin/audit-log"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/api/admin")) {
    const token = await getToken({ req, secret: process.env.AUTH_SECRET });
    if (!token) {
      return NextResponse.json(
        { error: "Authentication required", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }
    // Fine-grained permission checks live in the route handlers.
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    const token = await getToken({ req, secret: process.env.AUTH_SECRET });
    const isPublicPath = PUBLIC_ADMIN_PATHS.some((p) => pathname.startsWith(p));

    if (isPublicPath) {
      // Already signed in? Skip the login screen.
      if (token && pathname === "/admin/login") {
        return NextResponse.redirect(new URL("/admin", req.url));
      }
      return NextResponse.next();
    }

    if (!token) {
      const loginUrl = new URL("/admin/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (
      SUPER_ADMIN_ONLY_PAGES.some((p) => pathname.startsWith(p)) &&
      token.role !== "SUPER_ADMIN"
    ) {
      return NextResponse.redirect(new URL("/admin", req.url));
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
