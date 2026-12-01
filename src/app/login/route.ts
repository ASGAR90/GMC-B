import { NextResponse, type NextRequest } from "next/server";
import { authorizeUrl, config, FLOW_COOKIE, randomToken, safeReturnTo, seal, type Flow } from "@/lib/auth";

// Starts sign-in: remembers state, PKCE verifier, nonce and destination in a short-lived signed cookie, then sends
// the visitor to Blocks IAM's hosted login.
export async function GET(request: NextRequest) {
  const c = config();
  if (!c) return new NextResponse("Sign-in is not configured for this deployment.", { status: 503 });

  const flow: Flow = {
    state: randomToken(),
    verifier: randomToken(48),
    nonce: randomToken(),
    returnTo: safeReturnTo(request.nextUrl.searchParams.get("returnTo")),
    exp: Math.floor(Date.now() / 1000) + 600,
  };
  const res = NextResponse.redirect(await authorizeUrl(c, flow));
  res.cookies.set(FLOW_COOKIE, await seal(flow, c.sessionSecret), {
    httpOnly: true,
    secure: true,
    sameSite: "lax", // must survive the top-level redirect back from IAM
    path: "/login",
    maxAge: 600,
  });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
