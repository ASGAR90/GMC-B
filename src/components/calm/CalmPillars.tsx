'use client'

import { useRef } from 'react'

import { calm } from '@/content/home'
import { gsap, useGSAP } from '@/lib/gsap'

import { drawTopo } from '../intro/topo'
import { cls } from './cls'
import s from './CalmPillars.module.css'
import type { Motion } from './motion'
import { darkWhile } from './tone'

/**
 * What GMC is meant for: Nature, Culture, Compassion. Right after the King's Vision, on the same white ground.
 * It follows straight on from the King's Vision (they belong together but do not fit one screen). Each of the
 * three is set like a logo lockup (the user's reference, 16 Dec 2026): its pattern centred above its name,
 * then one line, over a very faint topo map.
 * Motion v1: the three rise in turn as it scrolls on. Motion v2 (17 Dec 2026): its own full screen; once settled,
 * the marks pop in together, the names rise in and the lines follow 0.15 s later (CalmPillars.module.css).
 */
export function CalmPillars({ motion = 'v1' }: { motion?: Motion }) {
  const root = useRef<HTMLElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)
  const { pillars } = calm

  useGSAP(
    () => {
      // The same faint topo map as the King's Vision, fainter still.
      const draw = () => {
        const t = topo.current
        if (t) drawTopo(t, t.clientWidth, t.clientHeight)
      }
      draw()
      window.addEventListener('resize', draw)
      // Motion v2: the deck brings it in and marks it `on`; the three come in by CSS.
      if (motion !== 'v1') return () => window.removeEventListener('resize', draw)

      darkWhile(root.current, 'calmNav', 'top top+=40', 'bottom top+=40')
      darkWhile(root.current, 'calmMark', 'top bottom-=60', 'bottom bottom-=60')

      const q = gsap.utils.selector(root)
      // Motion only when the visitor has not asked for less. (A plain check, not gsap.matchMedia: its nested
      // contexts made GSAP's cleanup loop forever on hot reload, filling the dev overlay with errors.)
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // The three rise in turn: mark, name, line.
        gsap
          .timeline({
            paused: true,
            scrollTrigger: {
              trigger: root.current,
              start: 'top 70%',
              toggleActions: 'play none none reverse',
            },
          })
          .fromTo(
            q(`${cls(s.glyph)}`),
            { y: 40, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 1.1, ease: 'power3.out', stagger: 0.14 },
            0,
          )
          .fromTo(
            q(`${cls(s.name)}`),
            { y: 24, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 1, ease: 'power2.out', stagger: 0.14 },
            0.2,
          )
          .fromTo(
            q(`${cls(s.line)}`),
            { y: 18, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 1, ease: 'power2.out', stagger: 0.14 },
            0.35,
          )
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
      id="principles"
      className={s.pillars}
      aria-label={pillars.label}
    >
      <canvas ref={topo} className={s.topo} aria-hidden />
      <ul className={s.list}>
        {pillars.items.map((item) => (
          <li key={item.key} className={s.item}>
            <Glyph kind={item.key} />
            <h2 className={s.name}>{item.name}</h2>
            <p className={s.line}>{item.line}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * The three marks are the user's own drawings (Nature, Culture, Compassion; 16 Dec 2026), served from
 * /images/calm. They are used as masks, so they take the text colour.
 */
function Glyph({ kind }: { kind: string }) {
  return (
    <span className={s.glyph} style={{ ['--mark' as string]: `url(/images/calm/${kind}.svg)` }} aria-hidden />
  )
}
