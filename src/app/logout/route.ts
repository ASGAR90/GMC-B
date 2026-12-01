import { NextResponse } from 'next/server'
import { SESSION_COOKIE } from '@/lib/auth'

// Ends this site's session and shows a signed-out page. It doesn't go back to /login: Blocks IAM remembers the
// person (it offers no end-session endpoint), so sign-in would let them straight back in.
export const dynamic = 'force-dynamic'

const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Signed out · Gelephu Mindfulness City</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;padding:16px;box-sizing:border-box;background:#f2efe6;color:#1a1416;font:17px/1.6 Georgia,'Times New Roman',serif">
<main style="width:100%;max-width:400px">
<p style="margin:0;font:11px/1 ui-monospace,Menlo,monospace;letter-spacing:.22em;text-transform:uppercase;color:#53052c">Signed out</p>
<h1 style="margin:12px 0 0;font-weight:400;font-size:40px;line-height:1.1">You’re signed out</h1>
<p style="margin:16px 0 32px;color:#6e6460">You’ve left this preview. Sign in again whenever you want to come back.</p>
<a href="/login" style="display:flex;align-items:center;justify-content:center;height:48px;background:#53052c;color:#f2efe6;text-decoration:none;font:600 14px/1 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase">Sign in again</a>
</main></body></html>`

export function GET() {
  const res = new NextResponse(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  })
  res.cookies.delete({ name: SESSION_COOKIE, path: '/' })
  return res
}
