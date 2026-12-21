// Self-check of the gate's logic in Node: `GATE_KEY=<the passkey> node gate/gate.test.mjs` (run from the repo root).
// The key comes from the environment so it is never written in the repository.
import assert from 'node:assert/strict'
import gate from './gate.js'

const key = process.env.GATE_KEY
assert.ok(key, 'set GATE_KEY to the passkey')
const ask = async (body, method = 'POST') => {
  const r = { method, requestText: body, headersOut: {}, return: (status) => (r.status = status) }
  await gate.submit(r)
  return r
}
const visit = (cookie) => gate.ok({ variables: { cookie_gmc_key: cookie } })

const right = await ask(key)
assert.equal(right.status, 204)
const cookie = /gmc_key=([0-9a-f]{64});/.exec(right.headersOut['Set-Cookie'])?.[1]
assert.ok(cookie, 'the right key sets the cookie')
assert.match(right.headersOut['Set-Cookie'], /HttpOnly; Secure; SameSite=Lax/)
assert.equal((await ask(`  ${key.toLowerCase()} `)).status, 204, 'capitals and stray spaces do not matter')
assert.equal((await ask(key + 'x')).status, 403)
assert.equal((await ask('')).status, 403)
assert.equal((await ask('x'.repeat(500))).status, 403)
assert.equal((await ask(key, 'GET')).status, 405)
assert.equal(visit(cookie), '1')
assert.equal(visit(undefined), '0', 'no cookie')
assert.equal(visit('1'), '0', 'a made-up cookie')
assert.equal(visit(cookie.replace(/.$/, (c) => (c === '0' ? '1' : '0'))), '0', 'a cookie one digit off')
const file = (await import('node:fs')).readFileSync('gate/key.json', 'utf8')
assert.ok(
  !file.includes(cookie) && !file.toUpperCase().includes(key.toUpperCase()),
  'key.json gives away neither',
)
console.log('gate: 12 checks passed')
