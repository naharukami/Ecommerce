import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth-constants";

const TUTOR_PREFIX = "/tutor";
const STUDENT_PREFIX = "/student";
const ADMIN_PREFIX = "/admin";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname === "/") {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-pathname", pathname);

    if (hasSession) {
      // Clear from downstream server rendering so verifySession() returns null immediately
      requestHeaders.delete("cookie");
      const response = NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      });
      // Clear from the client browser
      response.cookies.delete(SESSION_COOKIE);
      return response;
    }
  }

  const isProtected =
    pathname.startsWith(TUTOR_PREFIX) ||
    pathname.startsWith(STUDENT_PREFIX) ||
    pathname.startsWith(ADMIN_PREFIX) ||
    pathname === "/sessions" ||
    pathname.startsWith("/sessions/");

  if (isProtected && !hasSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    "/",
    "/tutor/:path*",
    "/student/:path*",
    "/admin/:path*",
    "/sessions",
    "/sessions/:path*",
  ],
};
