'use client'

import { type ReactNode, useRef } from 'react'

import { calm } from '@/content/home'
import { gsap, useGSAP } from '@/lib/gsap'

import a2 from './CalmAct2.module.css'
import { cls } from './cls'
import s from './CalmMasterplan.module.css'
import { darkWhile, setTone } from './tone'

/**
 * The masterplan, right after GMC City now (17 Dec 2026), in the layout of the user's reference: on a white
 * ground, two short titles (one left, one right) above a wide picture, and a tall card in the middle with the
 * opening words and the way to the masterplan.
 *
 * Scrolling on, the section holds while the card, in the sector map's terracotta, grows to fill the screen; the
 * sector map (the home page's About, next on the page) then follows on the same colour.
 *
 * The card is one full-screen layer cut down to the card's size (clip-path), opened by a single number, --open
 * (0 = the card, 1 = the whole screen).
 *
 * What follows the section is passed in as children, so it can wait over the hold's last part; it is switched on
 * once the screen is all terracotta (its ground is the same colour) and its contents come in by themselves.
 */
export function CalmMasterplan({ children }: { children?: ReactNode }) {
  const root = useRef<HTMLElement>(null)
  const next = useRef<HTMLDivElement>(null)
  const { masterplan: m } = calm

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const q = gsap.utils.selector(el)
      const layer = q(`${cls(s.card)}`)[0] as HTMLElement | undefined
      if (!layer) return

      // Light ground under the nav until the terracotta reaches it.
      darkWhile(el, 'calmMark', 'top bottom-=60', 'bottom bottom-=60')

      // Motion only when the visitor has not asked for less. (A plain check, not gsap.matchMedia: its nested
      // contexts made GSAP's cleanup loop forever on hot reload, filling the dev overlay with errors.)
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        darkWhile(el, 'calmNav', 'top top+=40', 'bottom top+=40')
        return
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
      // terracotta as the card, so it is simply switched on (no fade) once the card fills the screen: nothing of
      // the page under it can show through on the way in (a fade let the white below flash through). Its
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
      // The nav's tone is set on every frame of the hold (dark on the white, light once the terracotta reaches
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

      // While the section is under the nav and before the scrubbed hold starts, the nav is dark on white.
      darkWhile(el, 'calmNav', 'top top+=40', 'top top')
      return () => setTone('calmNav', null)
    },
    { scope: root },
  )

  return (
    <>
      <section ref={root} id="masterplan" className={s.plan} aria-labelledby="masterplan-title">
        <div className={s.sticky}>
          <h2 id="masterplan-title" className={s.title}>
            <span className={s.left}>{m.left}</span> <span className={s.right}>{m.right}</span>
          </h2>

          <figure className={s.band}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.image.src} alt={m.image.alt} loading="lazy" />
            <figcaption className={s.credit}>{m.image.credit}</figcaption>
          </figure>

          <div className={s.card}>
            <div className={s.cardInner}>
              <p className={s.cardText}>{m.card.text}</p>
              <a className={a2.cta} href={m.card.link.href}>
                <span className={a2.ctaInner}>
                  <svg
                    className={a2.loop}
                    viewBox="0 0 280 100"
                    fill="none"
                    preserveAspectRatio="none"
                    aria-hidden
                  >
                    <path
                      d="M142 7 C62 11 5 31 7 58 C9 85 88 97 158 92 C228 87 277 64 274 43 C271 27 233 19 196 17"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                  <span className={a2.ctaText}>{m.card.link.label}</span>
                </span>
              </a>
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
