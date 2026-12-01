import { NextResponse, type NextRequest } from "next/server";
import { config, exchangeCode, FLOW_COOKIE, seal, SESSION_COOKIE, SESSION_HOURS, unseal, type Flow, type Session } from "@/lib/auth";

// Blocks IAM returns here with ?code&state. The server checks state, exchanges the code (PKCE + client secret),
// verifies the ID token, and issues its own signed session cookie.
export async function GET(request: NextRequest) {
  const c = config();
  if (!c) return new NextResponse("Sign-in is not configured for this deployment.", { status: 503 });

  const params = request.nextUrl.searchParams;
  const flow = await unseal<Flow>(request.cookies.get(FLOW_COOKIE)?.value, c.sessionSecret);
  const code = params.get("code");

  if (params.get("error") || !code || !flow || params.get("state") !== flow.state) {
    console.warn("login callback rejected:", params.get("error") ?? (!flow ? "no or expired login state" : "state mismatch"));
    return failed(c.origin);
  }

  try {
    const claims = await exchangeCode(c, code, flow);
    const session: Session = {
      sub: String(claims.sub),
      name: typeof claims.name === "string" ? claims.name : undefined,
      email: typeof claims.email === "string" ? claims.email : undefined,
      exp: Math.floor(Date.now() / 1000) + SESSION_HOURS * 3600,
    };
    const res = NextResponse.redirect(new URL(flow.returnTo, c.origin));
    res.cookies.set(SESSION_COOKIE, await seal(session, c.sessionSecret), {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_HOURS * 3600,
    });
    res.cookies.delete({ name: FLOW_COOKIE, path: "/login" });
    res.headers.set("Cache-Control", "no-store");
    return res;
  } catch (e) {
    console.error("login callback failed:", e instanceof Error ? e.message : e);
    return failed(c.origin);
  }
}

function failed(origin: string) {
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Sign-in failed</title>
<body style="font:16px/1.5 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#f2efe6;color:#1a1416">
<main style="text-align:center"><p>Sign-in didn't complete.</p><p><a href="${origin}/login" style="color:#53052c">Try again</a></p></main>`;
  return new NextResponse(html, { status: 401, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
