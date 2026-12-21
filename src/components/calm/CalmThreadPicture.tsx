'use client'

import { useRef } from 'react'

import { calm } from '@/content/home'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'

import { drawTopo } from '../intro/topo'
import s from './CalmThreadPicture.module.css'
import { cls } from './cls'
import { BAND, FROM_LETTER, FROM_SMALL, letters, OPEN, RISE, SMALL } from './heroEntrance'
import { setTone } from './tone'

const thread = calm.threadPicture

/** The diamond with its arrow, in the corner of both faces. */
function Go({ out }: { out: boolean }) {
  return (
    <span className={s.go} aria-hidden>
      <span className={s.diamond}>
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={out ? 'M5 11 11 5M6 5h5v5' : 'M3 8h10M9 4l4 4-4 4'} />
        </svg>
      </span>
    </span>
  )
}

/**
 * "Your thread starts here" as the previous version had it (user, 21 Dec 2026): one still render filling the screen,
 * the heading on it and the six ways in as cream cards in two offset rows (components/thread/Thread.tsx, which stays
 * as it is). It comes in like the calm page's other sections, as the hero does: the picture opens from a band as it
 * scrolls up, the title letter by letter, then the cards open one after another. Each card shows
 * its words on our pattern, and turns over on hover or keyboard focus to the same words on its picture (user, 21 Dec 2026).
 */
export function CalmThreadPicture() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      // our pattern for the cards' fronts, placed in a card as it is in a section: the whole topo map, centred, faded
      // out before the edges (drawn once at section size and shown about four times smaller)
      const topo = document.createElement('canvas')
      drawTopo(topo, 800, 960, undefined, 4)
      el.style.setProperty('--topo', `url(${topo.toDataURL()})`)

      // light words in the nav while the picture is under it
      ScrollTrigger.create({
        trigger: el,
        start: 'top top+=60',
        end: 'bottom top+=60',
        refreshPriority: -1,
        onToggle: (self) => setTone('calmNav', self.isActive ? 'light' : null),
        onKill: () => setTone('calmNav', null),
      })
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      const q = gsap.utils.selector(el)
      gsap.fromTo(q(cls(s.back)), BAND, {
        ...OPEN,
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'top top', scrub: 0.8, refreshPriority: -1 },
      })
      const tl = gsap
        .timeline({
          scrollTrigger: {
            trigger: el,
            start: 'top 30%',
            toggleActions: 'play none none reverse',
            refreshPriority: -1,
          },
        })
        .fromTo(letters(q(cls(s.script))[0]), FROM_LETTER, RISE, 0)
        .fromTo(letters(q(cls(s.title))[0]), FROM_LETTER, RISE, 0.2)
      q(cls(s.card)).forEach((card, i) => {
        const at = 0.35 + i * 0.12
        tl.fromTo(card, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: 'sine.out' }, at)
          // open a little past its edges, so the card is not cut while it turns
          .fromTo(card, BAND, { ...OPEN, clipPath: 'inset(-20% -40px -20% -40px)', duration: 0.9 }, at)
          .fromTo(letters(card.querySelector(cls(s.name))), FROM_LETTER, RISE, at + 0.4)
          .fromTo(
            card.querySelectorAll([s.site, s.text, s.go].map((c) => `${cls(s.front)} ${cls(c)}`).join()),
            FROM_SMALL,
            SMALL,
            at + 0.5,
          )
      })
    },
    { scope: root },
  )

  return (
    <section
      ref={root}
      id="take-part"
      className={s.thread}
      aria-labelledby="calm-thread-title"
      data-closing-leave
    >
      <div className={s.stage}>
        <div className={s.back} data-tone="dark" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thread.image} alt="" loading="lazy" />
        </div>

        <div className={s.layout}>
          <header className={s.head}>
            <p className={s.script}>{thread.script}</p>
            <h2 id="calm-thread-title" className={s.title}>
              {thread.title.map((line, i) => (
                <span key={line}>
                  {i > 0 && ' '}
                  {line}
                </span>
              ))}
            </h2>
          </header>

          <ul className={s.cards}>
            {thread.doors.map((d) => (
              <li key={d.title} className={s.card}>
                <a
                  className={s.link}
                  href={d.href}
                  target={d.site ? '_blank' : undefined}
                  rel={d.site ? 'noopener noreferrer' : undefined}
                >
                  {/* The card turns over on hover or focus: the same words on our pattern, then on its picture. */}
                  <span className={s.turn}>
                    <span className={s.front}>
                      <h3 className={s.name}>{d.title}</h3>
                      {d.site && <span className={s.site}>{d.site}</span>}
                      <span className={s.text}>{d.text}</span>
                      <Go out={!!d.site} />
                    </span>
                    <span className={s.reverse} aria-hidden>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={d.image} alt="" loading="lazy" />
                      <span className={s.name}>{d.title}</span>
                      {d.site && <span className={s.site}>{d.site}</span>}
                      <span className={s.text}>{d.text}</span>
                      <Go out={!!d.site} />
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
