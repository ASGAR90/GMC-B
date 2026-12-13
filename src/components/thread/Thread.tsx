'use client'

import { useRef } from 'react'

import { thread } from '@/content/home'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { LANDING } from '@/lib/motion'
import { headerZone } from '@/lib/headerTheme'
import { tilt } from '@/lib/tilt'

import s from './Thread.module.css'

function Arrow({ external }: { external?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {external ? <path d="M5 11 11 5M6 5h5v5" /> : <path d="M3 8h10M9 4l4 4-4 4" />}
    </svg>
  )
}

/**
 * Chapter 07 · Take part, "Your thread starts here": one still render filling the screen (no scroll
 * effects), the heading on it, and the six ways in as cream cards in two offset rows.
 */
export function Thread() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const q = gsap.utils.selector(el)

      // Over the picture: light header while this section is under it.
      const offZone = headerZone(el, 'light')

      // Waits pinned for one screen while the Investor sectors block above dissolves away over it, then
      // holds still, whole, for LANDING.hold more screens before it scrolls on. The cards stay hidden
      // during the dissolve and settle in, one after another, as it finishes; scrolling back above the
      // section hides them again so they play again next time.
      const cards = q(`.${s.card}`)
      let cardsIn = false
      const showCards = (on: boolean) => {
        if (on === cardsIn) return
        cardsIn = on
        gsap.to(
          cards,
          on
            ? { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: { each: 0.09, from: 'random' }, overwrite: true }
            : { autoAlpha: 0, y: 30, duration: 0.3, overwrite: true },
        )
      }
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.set(cards, { autoAlpha: 0, y: 30 })
        const len = 1 + LANDING.hold
        const cardsAt = LANDING.cardsAt / len
        ScrollTrigger.create({
          trigger: el,
          start: 'top top',
          end: () => `+=${window.innerHeight * len}`,
          pin: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => showCards(self.progress > cardsAt),
          onLeave: () => showCards(true),
          onLeaveBack: () => showCards(false),
          onRefresh: (self) => self.progress > cardsAt && showCards(true),
        })
        return () => {
          cardsIn = false
          gsap.set(cards, { clearProps: 'opacity,visibility,transform' })
        }
      })

      // Hover tilt: each card leans toward the pointer.
      const offTilt = tilt(q(`.${s.link}`), 9)

      return () => {
        mm.revert()
        offZone()
        offTilt()
      }
    },
    { scope: root },
  )

  return (
    <section ref={root} id="take-part" className={s.thread} data-nav="glass">
      <div className={s.back} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thread.image} alt="" loading="lazy" />
      </div>
      <div className={s.shade} aria-hidden />

      <header className={s.head}>
        <p className={s.script}>{thread.script}</p>
        <h2 className={s.title}>
          {thread.title.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </h2>
      </header>

      <ul className={s.cards}>
        {thread.doors.map((d, i) => (
          <li key={d.title} className={`${s.card} ${s[`c${i + 1}`]}`}>
            <a
              className={s.link}
              href={d.href}
              target={d.site ? '_blank' : undefined}
              rel={d.site ? 'noopener noreferrer' : undefined}
            >
              <span className={s.cardTitle}>{d.title}</span>
              {d.site && <span className={s.site}>{d.site}</span>}
              <span className={s.foot}>
                <span className={s.text}>{d.text}</span>
                <span className={s.diamond} aria-hidden>
                  <Arrow external={Boolean(d.site)} />
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
