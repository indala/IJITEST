import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

function getExternalUrl(path: string, req: NextRequest): URL {
  const hostHeader = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const host = hostHeader || req.nextUrl.host;
  const proto = req.headers.get("x-forwarded-proto") || "http";
  
  // Make sure to clean up host if it has multiple entries (some proxies append them)
  const cleanHost = (host.split(",")[0] || "").trim();
  
  return new URL(path, `${proto}://${cleanHost}`);
}

function isFetchRequest(req: NextRequest) {
  const accept = req.headers.get("accept") || "";
  const requestedWith = req.headers.get("x-requested-with") || "";
  const isJson = accept.includes("application/json") || requestedWith === "XMLHttpRequest";
  const isNonGet = req.method !== "GET";
  
  return isJson || isNonGet;
}

export default async function proxy(req: NextRequest) {
    const session = await auth.api.getSession({ headers: req.headers });
    const user = session?.user;
    const path = req.nextUrl.pathname;

    // Check if user is authenticated
    if (!user && path !== "/login") {
      const isRsc = req.nextUrl.searchParams.has("_rsc") || req.headers.get("x-next-rsc") !== null;
      const isAction = req.headers.get("next-action") !== null;

      if (isRsc || isAction) {
        return NextResponse.redirect(getExternalUrl("/login", req));
      }

      if (isFetchRequest(req)) {
        return new NextResponse(
          JSON.stringify({ success: false, error: "Unauthorized" }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" },
          }
        );
      }

      return NextResponse.redirect(getExternalUrl("/login", req));
    }

    // Redirect authenticated users away from /login
    if (path === "/login" && user) {
      const role = user.role || 'reviewer';
      return NextResponse.redirect(getExternalUrl(`/${role}`, req));
    }

    // Role-based protection
    if (path.startsWith("/admin") && user?.role !== "admin") {
      return NextResponse.redirect(getExternalUrl("/login", req));
    }
    if (path.startsWith("/editor") && !["admin", "editor"].includes(user?.role as string)) {
      return NextResponse.redirect(getExternalUrl("/login", req));
    }
    if (path.startsWith("/reviewer") && !["admin", "editor", "reviewer"].includes(user?.role as string)) {
      return NextResponse.redirect(getExternalUrl("/login", req));
    }
    if (path.startsWith("/author") && user?.role !== "author") {
      return NextResponse.redirect(getExternalUrl("/login", req));
    }

    return NextResponse.next();
}

// Keep auth API routes outside the proxy matcher to avoid intercepting their requests.
export const config = {
  matcher: [
    "/admin/:path*",
    "/editor/:path*",
    "/reviewer/:path*",
    "/author/:path*",
    "/login",
  ],
};