'use client'

import { useRef } from 'react'

import { vision } from '@/content/home'
import { gsap, useGSAP } from '@/lib/gsap'

import { drawTopo } from '../intro/topo'
import { cls } from './cls'
import type { Motion } from './motion'
import { darkWhile } from './tone'
import s from './CalmVision.module.css'

/**
 * The calm version's third section: His Majesty's vision, in the layout of the user's reference image
 * (16 Dec 2026): the title high on the left, the portrait standing in the middle with a small second picture
 * overlapping its lower-left corner, and the address with its link on the right, on white, over the faint topo map the home page uses.
 *
 * It arrives like every section here: it rises over the one before with a clean edge (it starts one screen
 * early, over the held second section), its pictures settling a little slower than the edge. Then the title
 * and the words come up softly. While it sits under the nav and the line mark, they turn dark. (Motion v1.)
 *
 * Motion v2 (steps, 17 Dec 2026): it slides up over the second section; once settled, the title rises in
 * (24px, 0.9 s / 1 s ER), the address and its link follow 0.15 s later (18px), and the flower pops in
 * (CalmVision.module.css).
 */
export function CalmVision({ motion = 'v1' }: { motion?: Motion }) {
  const root = useRef<HTMLElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)

  useGSAP(
    () => {
      const q = gsap.utils.selector(root)

      // The faint topo map behind everything, faded out towards the middle (as on the home page).
      const draw = () => {
        const t = topo.current
        if (t) drawTopo(t, t.clientWidth, t.clientHeight)
      }
      draw()
      window.addEventListener('resize', draw)
      // Motion v2: the deck brings it in and marks it `on`; its words and the flower come in by CSS.
      if (motion !== 'v1') return () => window.removeEventListener('resize', draw)

      // Nav and line mark turn dark while this light section is under them.
      darkWhile(root.current, 'calmNav', 'top top+=40', 'bottom top+=40')
      darkWhile(root.current, 'calmMark', 'top bottom-=60', 'bottom bottom-=60')

      // Motion only when the visitor has not asked for less. (A plain check, not gsap.matchMedia: its nested
      // contexts made GSAP's cleanup loop forever on hot reload, filling the dev overlay with errors.)
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // Coming in after the second section (as in the user's recording, 16 Dec 2026): on the same white, the
        // whole section fades in as it comes up, rather than sliding in with an edge.
        gsap.fromTo(
          q(`${cls(s.stage)}`),
          { autoAlpha: 0 },
          {
            autoAlpha: 1,
            ease: 'power1.inOut',
            scrollTrigger: { trigger: root.current, start: 'top 85%', end: 'top 15%', scrub: 0.6 },
          },
        )

        // Rising: the pictures start lower and settle slower than the edge; the small one moves a touch
        // more, so the two part in depth.
        const rise = { trigger: root.current, start: 'top bottom', end: 'top top', scrub: true }
        gsap.fromTo(
          q(`${cls(s.portrait)} img`),
          { yPercent: -12 },
          { yPercent: 0, ease: 'none', scrollTrigger: rise },
        )
        gsap.fromTo(
          q(`${cls(s.inset)}`),
          { y: () => window.innerHeight * 0.2 },
          { y: 0, ease: 'none', scrollTrigger: rise },
        )

        // Then the words come up softly.
        gsap
          .timeline({
            paused: true,
            scrollTrigger: {
              trigger: root.current,
              start: 'top 30%',
              toggleActions: 'play none none reverse',
            },
          })
          .fromTo(
            q(`${cls(s.heading)} > *`),
            { y: 40, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 1.1, ease: 'power3.out', stagger: 0.12 },
            0,
          )
          .fromTo(
            q(`${cls(s.copy)} > *`),
            { y: 24, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 1, ease: 'power2.out', stagger: 0.1 },
            0.35,
          )
      }

      return () => {
        window.removeEventListener('resize', draw)
      }
    },
    { scope: root, dependencies: [motion] },
  )

  return (
    <section
      data-layer
      data-tone="light"
      ref={root}
      id="vision"
      className={s.vision}
      aria-labelledby="calm-vision-title"
    >
      <canvas ref={topo} className={s.topo} aria-hidden />
      <div className={s.stage}>
        <header className={s.heading}>
          <p className={s.script}>{vision.script}</p>
          <h2 id="calm-vision-title" className={s.title}>
            {vision.title.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </h2>
        </header>

        <figure className={s.portrait}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={vision.image.src}
            alt={vision.image.alt}
            width={vision.image.width}
            height={vision.image.height}
          />
          <figcaption className={s.credit}>{vision.image.credit}</figcaption>
        </figure>

        {/* The flower mark where the small picture was (17 Dec 2026; the picture stays in the content). */}
        <span className={s.inset} aria-hidden />

        <div className={s.copy}>
          <h3 className={s.kicker}>{vision.kicker}</h3>
          <blockquote className={s.quote}>
            <p className={s.quoteText}>{vision.quote}</p>
          </blockquote>
          <p className={s.attribution}>{vision.attribution}</p>
          {/* The words inside a hand-drawn open loop (after the user's reference); it eases smaller on hover. */}
          <a className={s.cta} href={vision.cta.href}>
            <span className={s.ctaInner}>
              <svg
                className={s.loop}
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
              <span className={s.ctaText}>{vision.cta.label}</span>
            </span>
          </a>
        </div>
      </div>
    </section>
  )
}
