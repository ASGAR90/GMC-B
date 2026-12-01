import { NextResponse } from "next/server";
import { config, SESSION_COOKIE } from "@/lib/auth";

// Ends this site's session. (Blocks IAM may still remember the person, so the next sign-in can be one click.)
export function GET() {
  const origin = config()?.origin;
  const res = origin ? NextResponse.redirect(new URL("/login", origin)) : new NextResponse("Signed out.");
  res.cookies.delete({ name: SESSION_COOKIE, path: "/" });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
