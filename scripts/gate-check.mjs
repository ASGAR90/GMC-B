// Self-check for the login gate (src/proxy.ts, src/lib/auth.ts). Start a production build with test settings, then:
//   SESSION_SECRET=<same as server> node scripts/gate-check.mjs file://$PWD/src/lib/auth.ts http://127.0.0.1:<port>
// The server needs OIDC_ISSUER, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET, SESSION_SECRET and APP_ORIGIN=<that base URL>.
// Uses the real seal() from src/lib/auth.ts to mint sessions, so the signature format is the shipped one.
import assert from "node:assert/strict";
const { seal, unseal, safeReturnTo, SESSION_COOKIE } = await import(process.argv[2]);
const base = process.argv[3];
const secret = process.env.SESSION_SECRET;
// Per site: files that must be refused when signed out (first one is also fetched signed in), and text the home page shows.
const assets = (process.env.GATE_ASSETS ??
  "/media/hero/masterplan.mp4,/media/vision/opening-speech.jpg,/_next/image?url=%2Fmedia%2Fvision%2Fopening-speech.jpg&w=640&q=75,/experience/landmarks/index.html,/favicon.ico").split(",");
const homeText = new RegExp(process.env.GATE_TEXT ?? "Gelephu", "i");

const get = (path, { html = false, cookie } = {}) =>
  fetch(base + path, { redirect: "manual", headers: { ...(html ? { accept: "text/html" } : {}), ...(cookie ? { cookie } : {}) } });

// unit: seal/unseal, tampering, expiry, safe return paths
const now = Math.floor(Date.now() / 1000);
const good = await seal({ sub: "u1", exp: now + 60 }, secret);
assert.equal((await unseal(good, secret)).sub, "u1");
assert.equal(await unseal(good.slice(0, -2) + "xx", secret), null, "tampered signature rejected");
assert.equal(await unseal(await seal({ sub: "u1", exp: now - 1 }, secret), secret), null, "expired rejected");
assert.equal(await unseal(good, "y".repeat(40)), null, "wrong secret rejected");
assert.equal(safeReturnTo("//evil.com"), "/");
assert.equal(safeReturnTo("https://evil.com"), "/");
assert.equal(safeReturnTo("/vision?x=1"), "/vision?x=1");

// signed out: page → /login, assets → 401
let r = await get("/", { html: true });
assert.equal(r.status, 307, "page redirects");
assert.match(r.headers.get("location"), /\/login\?returnTo=%2F$/);
for (const p of assets)
  assert.equal((await get(p)).status, 401, `asset blocked: ${p}`);
assert.match((await get(assets[0])).headers.get("x-robots-tag"), /noindex/);

// sign-in start: redirect to Blocks IAM authorize with PKCE, flow cookie set
r = await get("/login?returnTo=%2Fvision");
assert.equal(r.status, 307);
const auth = new URL(r.headers.get("location"));
assert.equal(auth.origin, "https://iam.seliseblocks.com");
assert.equal(auth.searchParams.get("code_challenge_method"), "S256");
assert.equal(auth.searchParams.get("redirect_uri"), `${base}/login/callback`);
assert.match(r.headers.get("set-cookie"), /gmc_login=.*HttpOnly/i);

// callback without valid state → sign-in-failed page, no session
r = await get("/login/callback?code=x&state=y");
// GMC redirects to its /sign-in-failed page; GMC-B and GMC-C answer with their own 401 page.
assert.ok(r.status === 401 || (r.status === 303 && /\/sign-in-failed$/.test(r.headers.get("location"))), `callback rejected (${r.status})`);
assert.equal(r.headers.get("set-cookie") ?? "", "");

// tampered session → still blocked; valid session → content served
assert.equal((await get("/", { html: true, cookie: `${SESSION_COOKIE}=${good.slice(0, -2)}xx` })).status, 307);
const cookie = `${SESSION_COOKIE}=${await seal({ sub: "u1", exp: now + 600 }, secret)}`;
r = await get("/", { html: true, cookie });
assert.equal(r.status, 200, "signed-in page served");
assert.match(await r.text(), homeText);
r = await get(assets[0], { cookie });
assert.equal(r.status, 200, "signed-in video served");
r = await get("/logout");
assert.equal(r.headers.get("set-cookie")?.includes(`${SESSION_COOKIE}=;`) ?? false, true, "logout clears session");
// Blocks IAM keeps its own login, so going back to /login would sign the person straight in again.
assert.doesNotMatch(r.headers.get("location") ?? "", /\/login$/, "logout doesn't bounce to sign-in");
assert.equal(r.headers.get("x-nextjs-cache"), null, "logout runs per request (not prerendered)");

console.log("gate self-check: all assertions passed");
