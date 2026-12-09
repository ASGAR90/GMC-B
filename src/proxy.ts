import { NextResponse, type NextRequest } from "next/server";
import { config as authConfig, SESSION_COOKIE, unseal, type Session } from "@/lib/auth";

// The whole site is private (client request): every page, video, image and map file needs a signed-in session.
// Only the sign-in routes and Next's own code bundles (no content) are reachable without one.
// Without login configuration: local development stays open; a production build fails closed.
// Client request (Dec 2026): the site is public for now. Set to false to require sign-in again.
const PUBLIC = true;

export async function proxy(request: NextRequest) {
  if (PUBLIC) return NextResponse.next();
  const c = authConfig();
  if (!c) {
    if (process.env.NODE_ENV !== "production") return NextResponse.next();
    return new NextResponse("Sign-in is not configured for this deployment.", { status: 503, headers: noIndex });
  }

  const session = await unseal<Session>(request.cookies.get(SESSION_COOKIE)?.value, c.sessionSecret);
  if (session) {
    const res = NextResponse.next();
    for (const [k, v] of Object.entries(noIndex)) res.headers.set(k, v);
    return res;
  }

  // Page navigations go to sign-in and come back; anything else (media, data, image requests) is simply refused.
  const isPage = request.method === "GET" && (request.headers.get("accept") ?? "").includes("text/html");
  if (!isPage) return new NextResponse("Sign in required.", { status: 401, headers: noIndex });
  const login = new URL("/login", c.origin);
  login.searchParams.set("returnTo", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login, { headers: noIndex });
}

const noIndex = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "private, no-store" };

export const config = {
  // everything except sign-in/out and Next's hashed JS/CSS bundles
  matcher: ["/((?!login|logout|_next/static).*)"],
};
