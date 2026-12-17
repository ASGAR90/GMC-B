// Self-check for the local answers: `npx tsx --tsconfig tsconfig.json src/components/askGmc/localAnswers.check.ts`
import assert from 'node:assert/strict'

import { answerLocally } from './localAnswers'

const cases: [question: string, answerStartsWith: string][] = [
  ['How do I get a visa or work pass for GMC?', 'Visas and passes'],
  ['Where do I apply for a visa?', 'Visas and passes'],
  ['How do I invest in GMC, and who do I contact?', 'The Economic Development Group'],
  ['What are the steps to get a financial services licence?', 'Financial services are licensed'],
  ['Where is GMC located?', 'GMC covers 4,046'],
  ['Who runs GMC?', 'GMC is led by'],
  ['Tell me about Joi Ito', 'Joichi'],
  ['What is the LLP act?', 'Limited Liability Partnerships Act'],
  ['What are the tax rates?', 'GMC has its own simplified'],
  ['Can foreigners own land?', 'Through its one-stop shop'],
  ['What is step 5?', 'GFSO licensing, step 5'],
  ['What is the North Foothills district?', 'North Foothills'],
  ['Who won the football match?', "I don't have that"],
]
for (const [q, start] of cases) assert.ok(answerLocally(q).startsWith(start), `${q} → ${answerLocally(q).slice(0, 60)}`)
console.log(`localAnswers: ${cases.length} checks passed`)
