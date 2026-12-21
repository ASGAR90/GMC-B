/**
 * The key gate (nginx njs): the whole site sits behind one shared passkey, checked here on the server, so without it
 * a browser is sent nothing but the key screen (gate/index.html).
 *
 * The passkey is NOT in this repository (which is public). gate/key.json holds only what `node gate/set-key.mjs`
 * derived from it with PBKDF2 (slow on purpose, so the file cannot be turned back into the key by guessing):
 *   verifier    the first half of the derived bytes: what a typed key must derive to
 *   cookieHash  the SHA-256 of the second half. That second half is the "remembered" cookie's value: it is in no
 *               file, and can only be made by someone who has the key.
 * To change the key (which also signs everyone out): run `node gate/set-key.mjs`, commit key.json, deploy.
 *
 * Plain JavaScript that runs the same in njs and in Node (gate/gate.test.mjs).
 */
import cr from 'crypto'
import fs from 'fs'

// Missing or broken key file: this throws, nginx does not start, and the site stays shut rather than open.
const KEY = JSON.parse(
  fs.readFileSync(typeof ngx === 'undefined' ? 'gate/key.json' : '/etc/nginx/njs/key.json'),
)
const COOKIE = 'gmc_key'
const DAYS = 30

const hex = (bytes) => Buffer.from(bytes).toString('hex')
const sha256 = (text) => cr.createHash('sha256').update(text).digest('hex')

/** What a typed key derives to, as hex: the verifier's half, then the cookie's half. */
async function derive(typed) {
  // typed as it was shared, whatever the capitals or stray spaces
  const key = Buffer.from(String(typed).trim().toUpperCase())
  const material = await crypto.subtle.importKey('raw', key, 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: Buffer.from(KEY.salt, 'hex'), iterations: KEY.iterations },
    material,
    512,
  )
  return hex(bits)
}

/** js_set $gate_ok: '1' when this request carries the remembered cookie of someone who entered the key. */
function ok(r) {
  const value = r.variables['cookie_' + COOKIE]
  return value && value.length === 64 && sha256(value) === KEY.cookieHash ? '1' : '0'
}

/** POST /__key with the typed key as the body: 204 and the cookie when it is right, 403 when it is not. */
async function submit(r) {
  if (r.method !== 'POST') return r.return(405)
  const typed = r.requestText || ''
  if (!typed || typed.length > 128) return r.return(403)
  const derived = await derive(typed)
  if (derived.slice(0, 64) !== KEY.verifier) return r.return(403)
  r.headersOut['Set-Cookie'] =
    `${COOKIE}=${derived.slice(64)}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`
  r.headersOut['Cache-Control'] = 'no-store'
  r.return(204)
}

const gate = { ok, submit, derive }
export default gate
