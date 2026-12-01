// Server-side login gate on SELISE Blocks IAM (OIDC), shared by proxy.ts and the /login routes.
// Confidential client, authorization-code flow with PKCE: our server exchanges the code, verifies the RS256 ID token
// against the tenant's JWKS, then issues its own HMAC-signed session cookie. proxy.ts checks that cookie on every
// request, so no page, video, image or map file is reachable without signing in. Web Crypto only, no dependencies.
//
// Environment (server only, from the repo's Blocks Release secret set):
//   OIDC_ISSUER         https://iam.seliseblocks.com/<tenantId>
//   OIDC_CLIENT_ID      the project's confidential OIDC client
//   OIDC_CLIENT_SECRET  its secret
//   SESSION_SECRET      32+ random characters; signs the session cookie
//   APP_ORIGIN          this deployment's https origin (the callback is APP_ORIGIN/login/callback)

export const SESSION_COOKIE = "gmc_session";
export const FLOW_COOKIE = "gmc_login";
export const SESSION_HOURS = 12;

export type Config = { issuer: string; clientId: string; clientSecret: string; sessionSecret: string; origin: string };

export function config(): Config | null {
  const c = {
    issuer: process.env.OIDC_ISSUER?.replace(/\/$/, "") ?? "",
    clientId: process.env.OIDC_CLIENT_ID ?? "",
    clientSecret: process.env.OIDC_CLIENT_SECRET ?? "",
    sessionSecret: process.env.SESSION_SECRET ?? "",
    origin: process.env.APP_ORIGIN?.replace(/\/$/, "") ?? "",
  };
  return c.issuer && c.clientId && c.clientSecret && c.sessionSecret.length >= 32 && c.origin ? c : null;
}

// ── encoding ────────────────────────────────────────────────────────────────────────────────────────────────────
const enc = new TextEncoder();
const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
export const randomToken = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));

// ── signed cookies (session, and the short-lived login flow state) ─────────────────────────────────────────────
async function hmacKey(secret: string) {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function seal(payload: object, secret: string): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(body)));
  return `${body}.${b64url(sig)}`;
}

/** Returns the payload if the signature is valid and `exp` (seconds) has not passed; otherwise null. */
export async function unseal<T extends { exp: number }>(value: string | undefined, secret: string): Promise<T | null> {
  if (!value) return null;
  const [body, sig] = value.split(".");
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret), fromB64url(sig), enc.encode(body));
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromB64url(body))) as T;
    return payload.exp > Date.now() / 1000 ? payload : null;
  } catch {
    return null;
  }
}

export type Session = { sub: string; name?: string; email?: string; exp: number };
export type Flow = { state: string; verifier: string; nonce: string; returnTo: string; exp: number };

// ── OIDC ────────────────────────────────────────────────────────────────────────────────────────────────────────
type Discovery = { issuer: string; authorization_endpoint: string; token_endpoint: string; jwks_uri: string };
let discovery: Promise<Discovery> | null = null;
function discover(issuer: string): Promise<Discovery> {
  discovery ??= fetch(`${issuer}/.well-known/openid-configuration`, { cache: "no-store" }).then((r) => {
    if (!r.ok) throw new Error(`OIDC discovery failed: ${r.status}`);
    return r.json() as Promise<Discovery>;
  });
  discovery.catch(() => (discovery = null)); // retry on the next request instead of caching a failure
  return discovery;
}

export async function pkceChallenge(verifier: string) {
  return b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(verifier))));
}

export async function authorizeUrl(c: Config, flow: Flow) {
  const d = await discover(c.issuer);
  const url = new URL(d.authorization_endpoint);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", c.clientId);
  url.searchParams.set("redirect_uri", `${c.origin}/login/callback`);
  url.searchParams.set("scope", "openid profile email");
  url.searchParams.set("state", flow.state);
  url.searchParams.set("nonce", flow.nonce);
  url.searchParams.set("code_challenge", await pkceChallenge(flow.verifier));
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

/** Exchanges the code at the token endpoint and returns the verified ID-token claims. */
export async function exchangeCode(c: Config, code: string, flow: Flow) {
  const d = await discover(c.issuer);
  const form = {
    grant_type: "authorization_code",
    code,
    redirect_uri: `${c.origin}/login/callback`,
    code_verifier: flow.verifier,
    client_id: c.clientId,
  };
  // Blocks stores confidential clients as client_secret_post, while its discovery lists client_secret_basic:
  // send the secret in the body first, and fall back to Basic once if the server rejects the client.
  const post = (basic: boolean) =>
    fetch(d.token_endpoint, {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        ...(basic ? { Authorization: `Basic ${btoa(`${encodeURIComponent(c.clientId)}:${encodeURIComponent(c.clientSecret)}`)}` } : {}),
      },
      body: new URLSearchParams(basic ? form : { ...form, client_secret: c.clientSecret }),
    });
  let res = await post(false);
  if (res.status === 401 || (res.status === 400 && (await res.clone().text()).includes("invalid_client"))) res = await post(true);
  if (!res.ok) throw new Error(`token exchange failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
  const tokens = (await res.json()) as { id_token?: string };
  if (!tokens.id_token) throw new Error("token response has no id_token");
  return verifyIdToken(tokens.id_token, c, d, flow.nonce);
}

type Jwk = JsonWebKey & { kid?: string };
let jwks: { keys: Jwk[]; at: number } | null = null;

async function verifyIdToken(token: string, c: Config, d: Discovery, nonce: string) {
  const [h, p, s] = token.split(".");
  if (!h || !p || !s) throw new Error("malformed id_token");
  const header = JSON.parse(new TextDecoder().decode(fromB64url(h))) as { alg: string; kid?: string };
  if (header.alg !== "RS256") throw new Error(`unexpected id_token alg ${header.alg}`);

  const keyFor = async (refresh: boolean) => {
    if (refresh || !jwks || Date.now() - jwks.at > 3600_000) {
      const r = await fetch(d.jwks_uri, { cache: "no-store" });
      if (!r.ok) throw new Error(`JWKS fetch failed: ${r.status}`);
      jwks = { keys: ((await r.json()) as { keys: Jwk[] }).keys, at: Date.now() };
    }
    return jwks.keys.find((k) => (header.kid ? k.kid === header.kid : k.kty === "RSA"));
  };
  const jwk = (await keyFor(false)) ?? (await keyFor(true)); // key rotation: refetch once
  if (!jwk) throw new Error("no matching signing key");

  const key = await crypto.subtle.importKey("jwk", { ...jwk, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, fromB64url(s), enc.encode(`${h}.${p}`)))) throw new Error("bad id_token signature");

  const claims = JSON.parse(new TextDecoder().decode(fromB64url(p))) as Record<string, unknown>;
  const now = Date.now() / 1000;
  const aud = claims.aud;
  if (claims.iss !== d.issuer) throw new Error("id_token issuer mismatch");
  if (!(aud === c.clientId || (Array.isArray(aud) && aud.includes(c.clientId)))) throw new Error("id_token audience mismatch");
  if (typeof claims.exp !== "number" || claims.exp < now - 60) throw new Error("id_token expired");
  if (claims.nonce !== undefined && claims.nonce !== nonce) throw new Error("id_token nonce mismatch");
  return claims;
}

/** Only same-site relative paths are allowed as a post-login destination. */
export function safeReturnTo(value: string | null | undefined) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/login") ? value : "/";
}
