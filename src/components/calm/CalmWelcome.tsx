'use client'

import { Fragment, useEffect, useRef } from 'react'

import { calm } from '@/content/home'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'

import { drawTopo } from '../intro/topo'
import { cls } from './cls'
import type { Motion } from './motion'
import { control } from './steps/deck'
import s from './CalmWelcome.module.css'
import { darkWhile } from './tone'

/**
 * The calm version's second section, after the user's recording (16 Dec 2026): on white with the faint topo map,
 * one statement in capitals, centred, with small rounded pictures set between its words (no flower or link under
 * it since 17 Dec 2026).
 *
 * Motion v1 (scrolling):
 * Coming in (as in the recording): each line gathers on its own as it comes on screen. Its words arrive from the
 * right, spread apart, and slide together into place, each leaving a fading trail of itself behind as it moves.
 * Landed: as you keep scrolling, a colour wave runs through the letters in reading order, as in the user's earlier
 * recording (7.16.04 PM): each letter starts pale grey, turns red-orange as the front reaches it, then settles to
 * the King's Vision olive as a second front follows about half the text behind.
 * Going out: the coming in played backwards: from the bottom line up, each line's words slide back out to the
 * right, spreading apart, trailing and fading, until nothing is left as the next section fades in.
 *
 * Motion v2 (steps, 17 Dec 2026): a state of the deck; it slides up over the hero. Once it has settled (the deck
 * marks it `on`), its lines come in from the right one after another (opacity 0.6 s EF, movement 1 s EJ, 0.12 s
 * apart), each word still trailing as it moves; then the same colour wave runs through the letters on its own
 * (CalmWelcome.module.css). It leaves with the deck's fade.
 */
// The three colours of the wave: grey and red-orange from the recording's frames; it settles on the olive of
// the King's Vision that follows, so the two sections read as one.
const GREY = '#cfcdc9'
const RED = '#ba2e06'
const INK = '#6b624f'

/** One word: its letters (for the colour wave; numbered from `from` across the statement for v2) inside an inner
 *  box (for the leaving), inside the piece. */
function Word({ text, from }: { text: string; from: number }) {
  return (
    <span className={`${s.piece} ${s.word}`} aria-hidden>
      <span className={s.inner}>
        {Array.from(text).map((c, k) => (
          <span key={k} className={s.ch} style={{ ['--c' as string]: from + k }}>
            {c}
          </span>
        ))}
      </span>
    </span>
  )
}

function Pill({ src }: { src: string }) {
  return (
    <span className={`${s.piece} ${s.pill}`} aria-hidden>
      <span className={s.inner}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" />
      </span>
    </span>
  )
}

export function CalmWelcome({ motion = 'v1' }: { motion?: Motion }) {
  const root = useRef<HTMLElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)
  const { welcome } = calm
  const label = welcome.statement.filter((p): p is string => typeof p === 'string').join(' ')

  // The statement as words and pictures, each word knowing where its letters start (for the v2 wave).
  let at = 0
  const parts = welcome.statement.map((part) =>
    typeof part === 'string'
      ? part.split(' ').map((w) => {
          const from = at
          at += w.length
          return { word: w, from }
        })
      : [{ pill: part.pill }],
  )

  // ── Motion v2: lay out the lines (each comes in 0.12 s after the one above, --i) and the topo map ──
  useEffect(() => {
    const el = root.current
    if (motion !== 'v2' || !el) return
    const layout = () => {
      const t = topo.current
      if (t) drawTopo(t, t.clientWidth, t.clientHeight)
      const rows: number[] = []
      el.querySelectorAll<HTMLElement>(cls(s.piece)).forEach((p) => {
        const y = p.offsetTop + p.offsetHeight / 2
        let i = rows.findIndex((r) => Math.abs(r - y) < p.offsetHeight * 0.5)
        if (i < 0) i = rows.push(y) - 1
        p.style.setProperty('--i', String(i))
      })
    }
    layout()
    let alive = true
    // the web fonts change where the lines break
    document.fonts.ready.then(() => alive && layout())
    const off = control(el, { resize: layout })
    return () => {
      alive = false
      off()
    }
  }, [motion])

  // ── Motion v1: scroll-driven ──
  useGSAP(
    (_ctx, contextSafe) => {
      if (motion !== 'v1') return
      const q = gsap.utils.selector(root)

      // The faint topo map, as in the other white sections.
      const draw = () => {
        const t = topo.current
        if (t) drawTopo(t, t.clientWidth, t.clientHeight)
      }
      draw()
      window.addEventListener('resize', draw)

      // Nav and line mark turn dark while this light section is under them.
      darkWhile(root.current, 'calmNav', 'top top+=40', 'bottom top+=40')
      darkWhile(root.current, 'calmMark', 'top bottom-=60', 'bottom bottom-=60')

      // Motion only when the visitor has not asked for less. (A plain check, not gsap.matchMedia: its nested
      // contexts made GSAP's cleanup loop forever on hot reload, filling the dev overlay with errors.)
      // Built once the web fonts are in: the lines are found from where the words sit, and the fonts change
      // where the lines break. (contextSafe keeps
      // everything made later in this component's cleanup.)
      const build = contextSafe!(() => {
        const pieces = q(`${cls(s.piece)}`) as HTMLElement[]

        // The statement's lines as laid out now (pieces grouped by where their middles sit), each coming from the
        // right: the words further along start further out.
        const rows: { items: HTMLElement[]; y: number }[] = []
        for (const el of pieces) {
          const r = el.getBoundingClientRect()
          const y = r.top + r.height / 2
          const row = rows.find((w) => Math.abs(w.y - y) < r.height * 0.5)
          if (row) row.items.push(el)
          else rows.push({ y, items: [el] })
        }
        const off = (i: number) => window.innerWidth * (0.05 + i * 0.035)

        // In: each line gathers as it comes on screen, its words sliding in from its side, with their trails
        // (--t, falling behind them: --d) fading as they settle.
        rows.forEach(({ items }) => {
          gsap.fromTo(
            items,
            { x: off, autoAlpha: 0, '--t': 1, '--d': 1 },
            {
              x: 0,
              autoAlpha: 1,
              '--t': 0,
              duration: 1.3,
              ease: 'expo.out',
              stagger: 0.06,
              scrollTrigger: { trigger: items[0], start: 'top 92%', toggleActions: 'play none none reverse' },
            },
          )
        })
        // Landed: the colour wave. Pale grey -> red-orange -> olive, letter by letter in reading order, the
        // dark front following about half the text behind the red one, tied to the scroll as in the recording.
        const chars = q(`${cls(s.ch)}`) as HTMLElement[]
        const step = 1 / Math.max(1, chars.length)
        gsap
          .timeline({
            defaults: { ease: 'none', duration: step * 6 },
            scrollTrigger: {
              trigger: root.current,
              start: 'top 20%',
              end: () => `top top-=${window.innerHeight * 1.05}`,
              scrub: 0.5,
              invalidateOnRefresh: true,
            },
          })
          .fromTo(chars, { color: GREY }, { color: RED, stagger: step }, 0)
          .to(chars, { color: INK, stagger: step }, 0.5)

        // Out: the coming in, backwards. From the bottom line up, each line's words slide back out to the right
        // (the furthest out first), spreading apart, their trails now falling to the left (--u, --e), and fade.
        const out = gsap.timeline({
          defaults: { ease: 'power2.in' },
          scrollTrigger: {
            trigger: root.current,
            // all within the hold, and over before the King's Vision starts to rise in (it overlaps this section's
            // last 30vh, CalmVision.module.css), so the two sections' words never sit on top of each other
            start: () => `bottom-=${window.innerHeight * 1.05} bottom`,
            end: () => `bottom-=${window.innerHeight * 0.3} bottom`,
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        })
        // Explicit start values (fromTo, not rendered until scrolled to) so the leaving never borrows a state
        // from the coming in.
        rows
          .slice()
          .reverse()
          .forEach(({ items }, k) => {
            // the leaving moves each piece's inner box (the coming in moves the outer one), so a quick scroll that
            // reaches the leaving while a word is still arriving cannot pull it back into place
            out.fromTo(
              items.map((el) => el.firstElementChild as HTMLElement),
              { x: 0, autoAlpha: 1, '--u': 0, '--e': -1 },
              {
                immediateRender: false,
                x: off,
                autoAlpha: 0,
                '--u': 1,
                duration: 1,
                stagger: { each: 0.06, from: 'end' },
              },
              0.3 + k * 0.3,
            )
          })
      })
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        let alive = true
        document.fonts.ready.then(() => {
          if (!alive || !root.current) return
          build()
          ScrollTrigger.refresh()
        })
        return () => {
          alive = false
          window.removeEventListener('resize', draw)
        }
      }

      return () => window.removeEventListener('resize', draw)
    },
    { scope: root, dependencies: [motion] },
  )

  return (
    <section
      data-layer
      data-tone="light"
      ref={root}
      id="welcome"
      className={s.welcome}
      aria-label={calm.nav.cityName.join(' ')}
    >
      <div className={s.sticky}>
        <canvas ref={topo} className={s.topo} aria-hidden />
        <div className={s.content}>
          <h2 className={s.statement} aria-label={label}>
            {parts.map((group, i) => (
              <Fragment key={i}>
                {i > 0 && ' '}
                {group.map((it, k) => (
                  <Fragment key={k}>
                    {k > 0 && ' '}
                    {'word' in it ? <Word text={it.word} from={it.from} /> : <Pill src={it.pill} />}
                  </Fragment>
                ))}
              </Fragment>
            ))}
          </h2>
        </div>
      </div>
    </section>
  )
}
