import Anthropic from '@anthropic-ai/sdk'

import knowledgeBase from '../../docs/chatbot/knowledge-base.md'

/*
 * "Ask the City": the GMC chatbot's server. The site's panel (src/components/askGmc) posts the conversation here;
 * this Worker adds the GMC knowledge base and streams Claude's answer back as plain text.
 * It exists so the Claude API key stays secret: it lives only in this Worker's secrets, never in the website.
 */

interface Env {
  ANTHROPIC_API_KEY: string
  ALLOWED_ORIGINS: string
  ASK_LIMIT: RateLimit
}

const MAX_TURNS = 10
const MAX_CHARS = 1000

const SYSTEM = [
  {
    type: 'text' as const,
    text: `${knowledgeBase}

---

Format: reply in plain text, without Markdown (no asterisks, headings, tables or bullet symbols). Write links as full addresses (https://...) and emails in full, so the website can make them clickable.`,
    cache_control: { type: 'ephemeral' as const },
  },
]

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('origin') ?? ''
    const allowed = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
    if (!allowed.includes(origin)) return new Response('Forbidden', { status: 403 })
    const cors = {
      'access-control-allow-origin': origin,
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'content-type',
      vary: 'origin',
    }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors })

    const ip = request.headers.get('cf-connecting-ip') ?? 'unknown'
    const { success } = await env.ASK_LIMIT.limit({ key: ip })
    if (!success) return new Response('Too many questions', { status: 429, headers: cors })

    const messages = readMessages(await request.json().catch(() => null))
    if (!messages) return new Response('Bad request', { status: 400, headers: cors })

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
    const stream = client.beta.messages.stream({
      model: 'claude-opus-5-5',
      // a cap on cost per answer; replies are asked to be two to five sentences
      max_tokens: 4096,
      output_config: { effort: 'low' },
      // if Claude declines a question, the API retries it on Anthropic's recommended fallback model
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      messages,
    })

    const encoder = new TextEncoder()
    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        let wrote = false
        try {
          for await (const event of stream) {
            if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
              controller.enqueue(encoder.encode(event.delta.text))
              wrote = true
            }
          }
          const final = await stream.finalMessage()
          if (!wrote || final.stop_reason === 'refusal') {
            controller.enqueue(
              encoder.encode(
                '\n\nI can’t help with that one. For questions about GMC, please see https://gmc.bt',
              ),
            )
          }
        } catch (error) {
          console.error('Ask the City:', error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error)
          if (!wrote) controller.enqueue(encoder.encode('Sorry, I couldn’t answer just now. Please try again, or visit https://gmc.bt'))
        } finally {
          controller.close()
        }
      },
      cancel() {
        stream.abort()
      },
    })

    return new Response(body, {
      headers: { ...cors, 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
    })
  },
} satisfies ExportedHandler<Env>

/** The conversation from the page, checked: alternating user/assistant text, starting and ending with the user. */
function readMessages(body: unknown): Anthropic.Beta.BetaMessageParam[] | null {
  const list = (body as { messages?: unknown } | null)?.messages
  if (!Array.isArray(list) || list.length === 0) return null
  const turns = list.slice(-MAX_TURNS)
  if (turns[0]?.role !== 'user') turns.shift()
  const out: Anthropic.Beta.BetaMessageParam[] = []
  for (const [i, t] of turns.entries()) {
    const role = i % 2 === 0 ? 'user' : 'assistant'
    if (t?.role !== role || typeof t.content !== 'string') return null
    const content = t.content.trim().slice(0, MAX_CHARS)
    if (!content) return null
    out.push({ role, content })
  }
  return out.at(-1)?.role === 'user' ? out : null
}
