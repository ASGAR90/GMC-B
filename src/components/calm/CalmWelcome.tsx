'use client'

import { Fragment, useEffect, useRef } from 'react'

import { calm } from '@/content/home'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'

import { drawTopo } from '../intro/topo'
import { cls } from './cls'
import { CalmWord } from './CalmWord'
import type { Motion } from './motion'
import { animateStatement } from './statementMotion'
import { control } from './steps/deck'
import s from './CalmWelcome.module.css'
import { darkWhile } from './tone'

/**
 * The calm version's second section, after the user's recording (16 Dec 2026): on white with the faint topo map,
 * one statement in capitals, centred, with small rounded pictures set between its words (no flower or link under
 * it since 17 Dec 2026).
 *
 * Motion v1 (scrolling):
 * All three are one timeline tied to the scroll (17 Dec 2026), so the section never sticks half-built.
 * Coming in (as in the recording): each line gathers as the section rises over the hero. Its words arrive from the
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
function Pill({ src }: { src: string }) {
  return (
    <span className={`${s.piece} ${s.pill}`} aria-hidden>
      <span className={s.inner}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img fetchPriority="low" src={src} alt="" />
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
      // One timeline for the whole section, scrubbed by the scroll from the moment the section's top enters
      // the screen to the moment its bottom leaves (user, 17 Dec 2026: "sometimes it feels broken"). Before,
      // the words came in on timers (toggleActions) while the leaving was scrubbed, so a quick scroll, a reload
      // part-way down or the two overlapping could leave words hidden or half-placed. Now every word's place,
      // trail and colour is worked out from the scroll position alone, so it reads the same however you get
      // there. Timeline units are screens of scroll (the section is 3.2 screens tall).
      let tl: gsap.core.Timeline | undefined
      const build = contextSafe!(() => {
        tl?.scrollTrigger?.kill()
        tl?.kill()
        // Out before the King's Vision's white reaches the words (CalmVision.module.css pulls it up 60svh).
        tl = root.current ? animateStatement(root.current, { leave: 2.05 }) : undefined
      })
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        let alive = true
        document.fonts.ready.then(() => {
          if (!alive || !root.current) return
          build()
          ScrollTrigger.refresh()
        })
        // the lines break differently at another width: find them again
        let wait = 0
        const rebuild = () => {
          clearTimeout(wait)
          wait = window.setTimeout(() => alive && root.current && (build(), ScrollTrigger.refresh()), 200)
        }
        window.addEventListener('resize', rebuild)
        return () => {
          alive = false
          clearTimeout(wait)
          window.removeEventListener('resize', draw)
          window.removeEventListener('resize', rebuild)
        }
      }

      return () => window.removeEventListener('resize', draw)
    },
    { scope: root, dependencies: [motion], revertOnUpdate: true },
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
                    {'word' in it ? <CalmWord text={it.word} from={it.from} /> : <Pill src={it.pill} />}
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
