'use client'

import { Fragment, useEffect, useRef } from 'react'

import { calm } from '@/content/home'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'

import s from './CalmRivers.module.css'
import w from './CalmWelcome.module.css'
import { CalmWord } from './CalmWord'
import { cls } from './cls'
import { startInkRiver } from './inkRiver'
import { animateStatement } from './statementMotion'
import { darkWhile } from './tone'
import { holdTopo } from './topoGround'

/** The floating clouds: hidden 20 Dec 2026 at the user's request, kept for later; true brings them back. */
const SHOW_CLOUDS: boolean = false

/**
 * The second section (user, 20 Dec 2026): their artifact "GMC ink river section". It holds while scrolling paints the
 * river (the drawing is in inkRiver.js), on white. The same day, at the user's request: the headline takes the
 * statement's transition (statementMotion.ts) and has three pictures between its words, each in its own stepped
 * shape after the "GMC City now" window; the clouds float by themselves.
 *
 * `flowsOn`: the river carries on in the next section (CalmVision's `river`), so it scrolls away with the page
 * instead of dissolving.
 */
export function CalmRivers({ flowsOn = false }: { flowsOn?: boolean }) {
  const track = useRef<HTMLElement>(null)
  const sec = useRef<HTMLDivElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)
  const sky = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const { rivers } = calm
  const label = rivers.heading.flatMap((l) => l.filter((p) => typeof p === 'string')).join(' ')

  useEffect(() => {
    if (!track.current || !sec.current || !canvas.current || !heading.current) return
    return startInkRiver({ track: track.current, sec: sec.current, cv: canvas.current, h: heading.current })
  }, [])

  // The faint topo map behind it, as in the other white sections.
  useEffect(() => holdTopo(topo.current), [])

  useGSAP(
    (_ctx, contextSafe) => {
      darkWhile(track.current, 'calmNav', 'top top+=40', 'bottom top+=40')
      darkWhile(track.current, 'calmMark', 'top bottom-=60', 'bottom bottom-=60')
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      // Built once the web fonts are in and again when the width changes, like the statement.
      let tl: gsap.core.Timeline | undefined
      let intro: gsap.core.Timeline | undefined
      let alive = true
      let wait = 0
      const build = contextSafe!(() => {
        if (!alive || !track.current) return
        tl?.scrollTrigger?.kill()
        tl?.kill()
        intro?.scrollTrigger?.kill()
        intro?.kill()
        // the wave fills the words with the other white sections' title colour (user, 20 Dec 2026)
        tl = animateStatement(track.current, { leave: 2.55, color: '#4f4839', enter: false })
        // Coming in (user, 21 Dec 2026): as the section lands, the title comes in like the hero's: letter by letter,
        // each rising out of its word (the hero's own time, ease and step), the three lines close behind one another;
        // each picture fades in as its line reaches it. The colour wave and the leaving stay on the scroll.
        intro = gsap.timeline({
          scrollTrigger: {
            trigger: track.current,
            // on phones the words sit right under the film, so they come in sooner
            start: () => (window.innerWidth <= 760 ? 'top 82%' : 'top 40%'),
            toggleActions: 'play none none reverse',
          },
        })
        const STEP = 0.026
        track.current.querySelectorAll(cls(s.line)).forEach((line, i) => {
          const at = i * 0.4
          let n = 0
          line.querySelectorAll(cls(w.piece)).forEach((piece) => {
            const letters = piece.querySelectorAll(cls(w.ch))
            if (!letters.length) {
              intro!.fromTo(
                piece,
                { autoAlpha: 0, '--t': 1 },
                { autoAlpha: 1, '--t': 0, duration: 0.75, ease: 'sine.out' },
                at + n * STEP,
              )
              n += 4
              return
            }
            // the word is the mask; it stays open at the sides, for the trails the words leave with
            gsap.set(piece.firstElementChild, { clipPath: 'inset(0 -2em)' })
            gsap.set(letters, { display: 'inline-block' })
            intro!.fromTo(
              letters,
              { yPercent: 105 },
              { yPercent: 0, duration: 0.68, ease: 'power2.out', stagger: STEP },
              at + n * STEP,
            )
            n += letters.length
          })
        })
        // The river and the clouds dissolve with the words, so nothing of them is left behind the King's Vision
        // as it rises in (unless the river flows on into it).
        const scene = [canvas.current, sky.current].filter(Boolean)
        gsap.set(scene, { opacity: 1 })
        if (!flowsOn) tl.to(scene, { opacity: 0, duration: 0.45 }, 2.8)
        ScrollTrigger.refresh()
      })
      const rebuild = () => {
        clearTimeout(wait)
        wait = window.setTimeout(build, 200)
      }
      document.fonts.ready.then(() => build())
      window.addEventListener('resize', rebuild)
      return () => {
        alive = false
        clearTimeout(wait)
        window.removeEventListener('resize', rebuild)
      }
    },
    { scope: track, dependencies: [flowsOn], revertOnUpdate: true },
  )

  return (
    <section ref={track} id="rivers" className={s.track} aria-labelledby="calm-rivers-title">
      <div ref={sec} className={s.sticky}>
        <canvas ref={topo} className={s.topo} aria-hidden />
        {SHOW_CLOUDS && (
          <div ref={sky} className={s.sky} aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className={s.cloud}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img fetchPriority="low" src="/images/calm/cloud.webp" alt="" />
              </span>
            ))}
          </div>
        )}
        <canvas ref={canvas} className={s.canvas} aria-hidden />
        <h2 ref={heading} id="calm-rivers-title" className={s.heading} aria-label={label}>
          {rivers.heading.map((line, i) => (
            <span key={i} className={s.line}>
              {/* the lines run on into one another on phones */}
              {i > 0 && ' '}
              {line.map((part, k) => (
                <Fragment key={k}>
                  {k > 0 && ' '}
                  {typeof part === 'string' ? (
                    part.split(' ').map((word, n) => (
                      <Fragment key={n}>
                        {n > 0 && ' '}
                        <CalmWord text={word} from={0} />
                      </Fragment>
                    ))
                  ) : (
                    <span className={`${w.piece} ${s.shape}`} data-shape={i} aria-hidden>
                      <span className={w.inner}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img fetchPriority="low" src={part.picture} alt="" />
                      </span>
                    </span>
                  )}
                </Fragment>
              ))}
            </span>
          ))}
        </h2>
      </div>
    </section>
  )
}
