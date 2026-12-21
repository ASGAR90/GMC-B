// Sets the site's passkey: `node gate/set-key.mjs`, type the key, Enter. Writes gate/key.json, which holds no key,
// only what gate.js needs to check one (see gate.js). Commit key.json and deploy; everyone enters the new key once.
// The key is read from the keyboard (or a pipe), never from the command line, so it stays out of shell history.
import { createHash, pbkdf2Sync, randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'

const rl = createInterface({ input: process.stdin, output: process.stderr, terminal: false })
process.stderr.write('Passkey: ')
const typed = ((await rl[Symbol.asyncIterator]().next()).value ?? '').trim().toUpperCase()
rl.close()
if (typed.length < 8) {
  console.error('Too short: use at least 8 characters.')
  process.exit(1)
}
const iterations = 200_000
const salt = randomBytes(16)
const derived = pbkdf2Sync(typed, salt, iterations, 64, 'sha256')
const key = {
  salt: salt.toString('hex'),
  iterations,
  verifier: derived.subarray(0, 32).toString('hex'),
  cookieHash: createHash('sha256').update(derived.subarray(32).toString('hex')).digest('hex'),
}
writeFileSync(new URL('./key.json', import.meta.url), JSON.stringify(key, null, 2) + '\n')
console.error('Wrote gate/key.json')
