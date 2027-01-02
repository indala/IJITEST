import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

function getExternalUrl(path: string, req: NextRequest): URL {
  const configuredAppUrl = process.env["NEXT_PUBLIC_APP_URL"];
  let configuredHost: string | null = null;
  if (configuredAppUrl) {
    try {
      configuredHost = new URL(configuredAppUrl).host;
    } catch {
      configuredHost = null;
    }
  }

  const rawForwardedHost = req.headers.get("x-forwarded-host");
  const candidateHost = ((rawForwardedHost || req.headers.get("host") || req.nextUrl.host).split(",")[0] || "").trim();
  const allowedHosts = new Set(
    [req.nextUrl.host, configuredHost, "localhost:3000", "127.0.0.1:3000"].filter(
      (h): h is string => Boolean(h),
    ),
  );
  const cleanHost = allowedHosts.has(candidateHost) ? candidateHost : (configuredHost || req.nextUrl.host);

  const rawProto = (req.headers.get("x-forwarded-proto") || "").split(",")[0]?.trim().toLowerCase();
  const proto = rawProto === "https" || rawProto === "http" ? rawProto : req.nextUrl.protocol.replace(":", "") || "http";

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

    // Redirect authenticated users away from /login on full document requests;
    // RSC navigations are handled by LoginPage's redirect() to avoid RSC fetch errors.
    const isRscOrPrefetch = req.nextUrl.searchParams.has("_rsc")
      || req.headers.get("rsc") !== null
      || req.headers.get("x-next-rsc") !== null
      || req.headers.get("next-router-prefetch") !== null;
    if (path === "/login" && user && !isRscOrPrefetch) {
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