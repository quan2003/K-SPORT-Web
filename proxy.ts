import { NextRequest, NextResponse } from "next/server";
import { ADMIN_TOKEN_COOKIE, parseUserSessionToken, USER_SESSION_COOKIE } from "@/lib/auth";
import { getComingSoonAllowedRoles, isComingSoonEnabled } from "@/lib/coming-soon";

const PUBLIC_DURING_COMING_SOON = new Set([
  "/coming-soon",
  "/login",
]);

function isPublicDuringComingSoon(pathname: string): boolean {
  if (PUBLIC_DURING_COMING_SOON.has(pathname)) return true;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return true;
  if (pathname.startsWith("/api/auth/")) return true;
  if (pathname === "/dang-ky" || pathname.startsWith("/dang-ky/")) return true;
  if (pathname === "/api/registration" || pathname.startsWith("/api/registration/")) return true;
  return false;
}

function hasAuthorizedSession(request: NextRequest): boolean {
  const userToken = request.cookies.get(USER_SESSION_COOKIE)?.value;
  const adminToken = request.cookies.get(ADMIN_TOKEN_COOKIE)?.value;
  const session = (userToken && parseUserSessionToken(userToken)) ||
    (adminToken && parseUserSessionToken(adminToken, { allowRemoteJwt: Boolean(process.env.KSPORT_ADMIN_API_URL) }));
  return Boolean(session && getComingSoonAllowedRoles().has(session.role));
}

export function proxy(request: NextRequest) {
  if (!isComingSoonEnabled()) return NextResponse.next();
  const { pathname } = request.nextUrl;
  if (pathname === "/coming-soon") {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-ksport-coming-soon", "1");
    return NextResponse.next({ request: { headers: requestHeaders } });
  }
  if (isPublicDuringComingSoon(pathname) || hasAuthorizedSession(request)) return NextResponse.next();
  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "K-SPORT đang trong chế độ chuẩn bị ra mắt.", code: "COMING_SOON" },
      { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "3600" } },
    );
  }
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-ksport-coming-soon", "1");
  const url = request.nextUrl.clone();
  url.pathname = "/coming-soon";
  url.search = "";
  return NextResponse.rewrite(url, { request: { headers: requestHeaders }, headers: { "Cache-Control": "public, max-age=0, must-revalidate" } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|images/|k-sport-favicon.svg|favicon.ico|robots.txt|sitemap.xml|opengraph-image).*)"],
};
