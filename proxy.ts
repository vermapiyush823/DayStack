import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

const PUBLIC_PATHS = ["/login", "/manifest.webmanifest", "/offline"];

export default auth((req) => {
  const { pathname, search } = req.nextUrl;

  // Always allow Auth.js endpoints, service worker, and public PWA routes
  if (
    pathname.startsWith("/api/auth") ||
    pathname === "/sw.js" ||
    pathname.startsWith("/swe-worker") ||
    PUBLIC_PATHS.some((path) => pathname === path)
  ) {
    if (pathname === "/login" && req.auth) {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  }

  const isAuthenticated = Boolean(req.auth);
  const isProtectedRoute =
    pathname === "/" ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/prep") ||
    pathname.startsWith("/gym") ||
    pathname.startsWith("/work") ||
    pathname.startsWith("/study") ||
    pathname.startsWith("/fitness") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/api/");

  if (isProtectedRoute && !isAuthenticated) {
    const loginUrl = new URL("/login", req.url);
    if (!pathname.startsWith("/api/")) {
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
