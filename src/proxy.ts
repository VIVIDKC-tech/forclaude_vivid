import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic gate: no session cookie → send to /login. The real session check
 * (database lookup) happens in the (app) layout and in every API route.
 */
const PROTECTED = ["/home", "/explore", "/categories", "/m/", "/compare", "/favorites", "/profile", "/brand/"];

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const needsAuth = PROTECTED.some((p) => pathname === p.replace(/\/$/, "") || pathname.startsWith(p.endsWith("/") ? p : `${p}/`) || pathname === p);
  if (needsAuth && !req.cookies.get("motly_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/home", "/explore", "/categories/:path*", "/categories", "/m/:path*", "/compare", "/favorites", "/profile", "/brand/:path*"],
};
