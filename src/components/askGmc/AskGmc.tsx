'use client'

import { Alegreya_Sans } from 'next/font/google'
import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'

import s from './AskGmc.module.css'
import { answerLocally } from './localAnswers'

/*
 * "Ask the City": the GMC chatbot (Figma 340:303, user, 17 Dec 2026). A pill at the bottom right opens a dark glass
 * panel; questions go to the chatbot server (chatbot-worker/, which holds the Claude API key and the knowledge base)
 * and the answer streams back as plain text.
 * With no server (NEXT_PUBLIC_ASK_GMC_URL unset, the demo the user asked for, 17 Dec 2026), it answers from the site's own
 * content in the browser (localAnswers.ts): no AI model, nothing sent anywhere.
 */
const ENDPOINT = process.env.NEXT_PUBLIC_ASK_GMC_URL

const alegreya = Alegreya_Sans({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-alegreya' })

const SUGGESTIONS = [
  { label: 'VISA Immigration Query', question: 'How do I get a visa or work pass for GMC?' },
  { label: 'Investment', question: 'How do I invest in GMC, and who do I contact?' },
  { label: "GFSO's 7-step licensing rules", question: 'What are the steps to get a financial services licence?' },
]

/** The server keeps only the last turns; the panel sends no more than this. */
const MAX_TURNS = 10
const MAX_CHARS = 1000

type Turn = { role: 'user' | 'assistant'; content: string }

const FAILED = 'Sorry, I couldn’t answer just now. Please try again in a moment, or visit https://gmc.bt'

export function AskGmc({ hidden }: { hidden?: boolean }) {
  const [open, setOpen] = useState(false)
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const pill = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const wasOpen = useRef(false)
  // bumped by "New chat": an answer still typing or streaming from the old chat stops writing
  const chat = useRef(0)
  const stop = useRef<AbortController | null>(null)

  // focus the question box on open, and hand focus back to the pill (mounted again) on close
  useEffect(() => {
    if (open) input.current?.focus({ preventScroll: true })
    else if (wasOpen.current) pill.current?.focus({ preventScroll: true })
    wasOpen.current = open
  }, [open])

  // follow the answer as it streams in
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [turns])

  if (hidden) return null

  const close = () => setOpen(false)

  const restart = () => {
    chat.current++
    stop.current?.abort()
    setTurns([])
    setDraft('')
    setBusy(false)
    input.current?.focus({ preventScroll: true })
  }

  async function ask(question: string) {
    const q = question.trim().slice(0, MAX_CHARS)
    if (!q || busy) return
    const history: Turn[] = [...turns, { role: 'user', content: q }]
    setTurns([...history, { role: 'assistant', content: '' }])
    setDraft('')
    setBusy(true)
    const mine = chat.current
    const stale = () => chat.current !== mine
    const write = (content: string) => {
      if (!stale()) setTurns((t) => [...t.slice(0, -1), { role: 'assistant', content }])
    }
    stop.current = new AbortController()
    try {
      if (!ENDPOINT) {
        // type the local answer out a few words at a time, like a streamed reply
        await wait(450)
        const words = answerLocally(q).split(/(?<= )/)
        for (let i = 1; i <= words.length && !stale(); i += 3) {
          write(words.slice(0, i + 2).join(''))
          await wait(28)
        }
        return
      }
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: history.slice(-MAX_TURNS) }),
        signal: stop.current.signal,
      })
      if (res.status === 429) return write('You’ve asked a lot of questions in a short time. Please wait a minute and try again.')
      if (!res.ok || !res.body) return write(FAILED)
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
      let text = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        text += value
        write(text)
      }
      if (!text) write(FAILED)
    } catch {
      write(FAILED)
    } finally {
      if (!stale()) setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void ask(draft)
  }

  return (
    <div className={`${s.root} ${alegreya.variable}`} data-tone="dark">
      {open ? (
        <section
          className={s.panel}
          role="dialog"
          aria-label="Ask the City"
          onKeyDown={(e) => e.key === 'Escape' && close()}
        >
          <div className={s.tools}>
            {turns.length > 0 && (
              <button type="button" className={s.tool} onClick={restart} aria-label="New chat" title="New chat">
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </button>
            )}
            <button type="button" className={s.tool} onClick={close} aria-label="Minimise Ask the City" title="Minimise">
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M8 12h8" />
              </svg>
            </button>
          </div>

          {/* once a chat starts, the header shrinks to one row so the conversation gets the room */}
          <header className={s.head} data-compact={turns.length > 0 || undefined}>
            <span className={s.emblem}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/ask/emblem.svg" alt="" width={42} height={42} />
            </span>
            <h2 className={s.title}>Ask the City</h2>
            <p className={s.subtitle}>What you want to know about the City ?</p>
          </header>

          <div ref={log} className={s.log} aria-live="polite" data-lenis-prevent>
            {turns.map((t, i) => (
              <p key={i} className={t.role === 'user' ? s.mine : s.reply}>
                {t.content ? linkify(t.content) : <span className={s.typing} aria-label="Answering" />}
              </p>
            ))}
          </div>

          <div className={s.chips} data-lenis-prevent>
            {SUGGESTIONS.map((c) => (
              <button key={c.label} type="button" className={s.chip} onClick={() => void ask(c.question)} disabled={busy}>
                {c.label}
              </button>
            ))}
          </div>

          <form className={s.field} onSubmit={submit}>
            <input
              ref={input}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={MAX_CHARS}
              placeholder="Ask anything about Gelephu Mindfulness City . . ."
              aria-label="Your question"
            />
            <button type="submit" className={s.send} aria-label="Send" disabled={busy || !draft.trim()}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M3.714 3.048a.498.498 0 0 0-.683.627l2.843 7.627a2 2 0 0 1 0 1.396l-2.842 7.627a.498.498 0 0 0 .682.627l18-8.5a.5.5 0 0 0 0-.904z" />
                <path d="M6 12h16" />
              </svg>
            </button>
          </form>
          <p className={s.note}>Answers come from GMC’s public information and may be incomplete. For decisions, check gmc.bt.</p>
        </section>
      ) : (
        <button ref={pill} type="button" className={s.pill} onClick={() => setOpen(true)} aria-haspopup="dialog">
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
            <path d="M8 12h.01M12 12h.01M16 12h.01" />
          </svg>
          <span className={s.pillLabel}>Ask GMC</span>
        </button>
      )}
    </div>
  )
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Plain-text answers with their web addresses and emails made clickable. */
const LINK = /(https?:\/\/[^\s)]+[^\s).,]|[\w.+-]+@[\w-]+\.[\w.]+[a-z])/gi

function linkify(text: string): ReactNode {
  return text.split(LINK).map((part, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>
    const href = part.includes('@') && !part.startsWith('http') ? `mailto:${part}` : part
    return (
      <a key={i} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
        {part}
      </a>
    )
  })
}
