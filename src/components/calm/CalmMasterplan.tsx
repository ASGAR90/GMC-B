'use client'

import { type ReactNode, useRef } from 'react'

import { calm } from '@/content/home'
import { gsap, useGSAP } from '@/lib/gsap'

import type { CSSProperties } from 'react'
import { drawTopo } from '../intro/topo'
import { CalmButton } from './CalmButton'
import { cls } from './cls'
import s from './CalmMasterplan.module.css'
import { RiverEnd } from './CalmProjects'
import { darkWhile, setTone } from './tone'

/** The mist's six patches (from the designer's rivers demo; tops in the photo's lower half, opacities lowered). */
const MIST = [
  { top: '38%', width: '38%', o: [0.25, 0.45], drift: 26, breathe: 7, delay: 0 },
  { top: '47%', width: '51%', o: [0.3, 0.5], drift: 32, breathe: 8.5, delay: -29 },
  { top: '56%', width: '64%', o: [0.35, 0.55], drift: 38, breathe: 10, delay: -22 },
  { top: '65%', width: '49%', o: [0.25, 0.45], drift: 44, breathe: 11.5, delay: -3 },
  { top: '74%', width: '62%', o: [0.3, 0.5], drift: 50, breathe: 13, delay: -20 },
  { top: '83%', width: '47%', o: [0.35, 0.55], drift: 55, breathe: 14.5, delay: -37 },
]

/**
 * The masterplan, right after GMC City now (17 Dec 2026), in the layout of the user's reference: on a white
 * ground with the faint topo map, two short titles (one left, one right) above a wide picture with soft mist, birds
 * crossing, and a tall burgundy card in the middle with the opening words, centred.
 *
 * Scrolling on, the section holds while the card, in the sector map's burgundy, grows to fill the screen; the
 * sector map (the home page's About, next on the page) then follows on the same colour.
 *
 * The card is one full-screen layer cut down to the card's size (clip-path), opened by a single number, --open
 * (0 = the card, 1 = the whole screen).
 *
 * What follows the section is passed in as children, so it can wait over the hold's last part; it is switched on
 * once the screen is all burgundy (its ground is the same colour) and its contents come in by themselves.
 */
export function CalmMasterplan({ children }: { children?: ReactNode }) {
  const root = useRef<HTMLElement>(null)
  const next = useRef<HTMLDivElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)
  const cardTopo = useRef<HTMLCanvasElement>(null)
  const { masterplan: m } = calm

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const q = gsap.utils.selector(el)
      const layer = q(`${cls(s.card)}`)[0] as HTMLElement | undefined
      if (!layer) return

      // The topo map the other sections use (user, 17 Dec 2026): faint dark lines on the cream, light lines on the
      // burgundy card (one full-screen layer, so the lines run on unbroken as it opens into the map, which has them too).
      const draw = () => {
        const t = topo.current
        if (t) drawTopo(t, t.clientWidth, t.clientHeight)
        const c = cardTopo.current
        if (c) drawTopo(c, c.clientWidth, c.clientHeight, '246, 237, 211')
      }
      draw()
      window.addEventListener('resize', draw)
      // the browser can drop a canvas when it is short of graphics memory: draw it again when it gives it back
      const maps = [topo.current, cardTopo.current]
      maps.forEach((c) => c?.addEventListener('contextrestored', draw))
      const stopDrawing = () => {
        window.removeEventListener('resize', draw)
        maps.forEach((c) => c?.removeEventListener('contextrestored', draw))
      }

      // Light ground under the nav until the burgundy reaches it.
      darkWhile(el, 'calmMark', 'top bottom-=60', 'bottom bottom-=60')

      // Motion only when the visitor has not asked for less. (A plain check, not gsap.matchMedia: its nested
      // contexts made GSAP's cleanup loop forever on hot reload, filling the dev overlay with errors.)
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        darkWhile(el, 'calmNav', 'top top+=40', 'bottom top+=40')
        return stopDrawing
      }

      // Arriving: the titles and the picture rise a little and fade in, then the card, as in the sections before.
      gsap
        .timeline({
          paused: true,
          scrollTrigger: { trigger: el, start: 'top 65%', toggleActions: 'play none none reverse' },
        })
        .fromTo(
          q(`${cls(s.title)} > span`),
          { y: 24, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 1, ease: 'power2.out', stagger: 0.12 },
          0,
        )
        .fromTo(
          q(`${cls(s.band)}`),
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 1.4, ease: 'power2.out' },
          0.1,
        )
        .fromTo(
          layer,
          { y: 60, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 1.2, ease: 'power3.out' },
          0.25,
        )

      // What follows (the sector map) waits, unseen, over the last part of the hold. Its ground is the same flat
      // burgundy as the card, so it is simply switched on (no fade) once the card fills the screen: nothing of
      // the page under it can show through on the way in (a fade let the ground below flash through). Its
      // contents (marked data-enter) then come in by themselves as the card nears full screen, and go again
      // when scrolling back.
      const follow = next.current
      const parts = follow ? Array.from(follow.querySelectorAll<HTMLElement>('[data-enter]')) : []
      if (follow) gsap.set(follow, { visibility: 'hidden' })
      const enter = gsap
        .timeline({ paused: true })
        .fromTo(
          parts,
          { autoAlpha: 0, marginTop: 24 },
          { autoAlpha: 1, marginTop: 0, duration: 1.1, ease: 'power2.out', stagger: 0.08 },
        )
      // (the rise is a top margin, not a transform: the rail, map and copy are placed with the CSS translate
      // property, which a transform tween would take over and lose)
      let entered = false
      let switched = false
      const follows = (open: number) => {
        const on = open >= 0.999
        if (follow && on !== switched) {
          switched = on
          follow.style.visibility = on ? 'visible' : 'hidden'
        }
        const go = open >= 0.96
        if (go !== entered) {
          entered = go
          if (go) enter.play()
          else enter.reverse()
        }
      }

      // Holding: the card's words fade and the card grows to the whole screen.
      const state = { open: 0 }
      const tone = (on: boolean) => setTone('calmNav', on ? (state.open > 0.92 ? 'light' : 'dark') : null)
      // The nav's tone is set on every frame of the hold (dark on the cream, light once the burgundy reaches
      // it), so it wins over the section before handing the tone back as this one arrives.
      const hold: gsap.core.Timeline = gsap.timeline({
        defaults: { ease: 'none' },
        onUpdate: () => tone(hold.scrollTrigger?.isActive ?? false),
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.6,
          onUpdate: (self) => tone(self.isActive),
          onToggle: (self) => tone(self.isActive),
        },
      })
      hold
        .to(q(`${cls(s.cardInner)}`), { autoAlpha: 0, y: -12, duration: 0.14, ease: 'power1.in' }, 0.04)
        .to(
          state,
          {
            open: 1,
            duration: 0.8,
            ease: 'power2.inOut',
            onUpdate: () => {
              layer.style.setProperty('--open', state.open.toFixed(4))
              follows(state.open)
            },
          },
          0.08,
        )
        // the rest of the hold, short (17 Dec 2026): the sector map, already on, settles the last few steps into
        // place while its contents come in, rather than rising up the whole screen
        .to({}, { duration: 0.12 })

      // While the section is under the nav and before the scrubbed hold starts, the nav is dark on the cream.
      darkWhile(el, 'calmNav', 'top top+=40', 'top top')
      return () => {
        setTone('calmNav', null)
        stopDrawing()
      }
    },
    { scope: root },
  )

  return (
    <>
      <section ref={root} id="masterplan" className={s.plan} aria-labelledby="masterplan-title">
        <div className={s.sticky}>
          <canvas ref={topo} className={s.topo} aria-hidden />
          {/* the river of the projects above runs on down into the card */}
          <RiverEnd className={s.river} />
          <h2 id="masterplan-title" className={s.title}>
            <span className={s.left}>{m.left}</span> <span className={s.right}>{m.right}</span>
          </h2>

          <figure className={s.band}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.image.src} alt={m.image.alt} loading="lazy" />
            <figcaption className={s.credit}>{m.image.credit}</figcaption>
            {/* Soft mist over the river (the designer's kit, feedback by section 08), kept subtle: six blurred
                ellipses drifting across the lower half, each slowly thickening and thinning, and a low band of fog
                swaying along the bottom. Still for people who ask for less motion. */}
            <div className={s.mist} aria-hidden>
              {MIST.map((c, i) => (
                <i
                  key={i}
                  className={s.cloud}
                  style={
                    {
                      top: c.top,
                      width: c.width,
                      '--o1': c.o[0],
                      '--o2': c.o[1],
                      animationDuration: `${c.drift}s, ${c.breathe}s`,
                      animationDelay: `${c.delay}s, ${-i * 2}s`,
                    } as CSSProperties
                  }
                />
              ))}
              <i className={s.fog} />
            </div>
          </figure>

          {/* The flock (the designer's animation kit, feedback by section 08): one animated SVG crossing the white
              band about every 35 seconds, dark here; its white copy sits inside the card, which is cut to the card's
              shape, so the birds turn white as they cross it. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.birds} src="/images/calm/birds-dark.svg" alt="" aria-hidden loading="lazy" />

          <div className={s.card}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={s.birds} src="/images/calm/birds-white.svg" alt="" aria-hidden loading="lazy" />
            <canvas ref={cardTopo} className={s.cardTopo} aria-hidden />
            {/* the words, and the way into the 3D map under them, in the middle (user, 21 Dec 2026) */}
            <div className={s.cardInner}>
              <p className={s.cardText}>{m.card.text}</p>
              <CalmButton href="#experience-map" label="Experience GMC" tone="dark" variant="outline" />
            </div>
          </div>
        </div>
      </section>
      {children && (
        <div ref={next} className={s.next}>
          {children}
        </div>
      )}
    </>
  )
}
