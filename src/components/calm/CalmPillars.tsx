'use client'

import { useRef } from 'react'

import { calm } from '@/content/home'
import { gsap, useGSAP } from '@/lib/gsap'

import { cls } from './cls'
import { FROM_LETTER, FROM_SMALL, letters, RISE, SMALL } from './heroEntrance'
import s from './CalmPillars.module.css'
import type { Motion } from './motion'
import { darkWhile } from './tone'
import { holdTopo } from './topoGround'

/**
 * What GMC is meant for: Nature, Culture, Compassion. Right after the King's Vision, on the same white ground.
 * It follows straight on from the King's Vision (they belong together but do not fit one screen). Each of the
 * three is set like a logo lockup (the user's reference, 16 Dec 2026): its pattern centred above its name,
 * then one line, over a very faint topo map.
 * Motion v1: the three come in with the hero's entrance as it scrolls on. Motion v2 (17 Dec 2026): its own full screen; once settled,
 * the marks pop in together, the names rise in and the lines follow 0.15 s later (CalmPillars.module.css).
 */
export function CalmPillars({ motion = 'v1' }: { motion?: Motion }) {
  const root = useRef<HTMLElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)
  const { pillars } = calm

  useGSAP(
    () => {
      // The same faint topo map as the King's Vision, fainter still.
      const letTopoGo = holdTopo(topo.current)
      // Motion v2: the deck brings it in and marks it `on`; the three come in by CSS.
      if (motion !== 'v1') return letTopoGo

      darkWhile(root.current, 'calmNav', 'top top+=40', 'bottom top+=40')
      darkWhile(root.current, 'calmMark', 'top bottom-=60', 'bottom bottom-=60')

      const q = gsap.utils.selector(root)
      // Motion only when the visitor has not asked for less. (A plain check, not gsap.matchMedia: its nested
      // contexts made GSAP's cleanup loop forever on hot reload, filling the dev overlay with errors.)
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // The hero's entrance (heroEntrance.ts; user, 21 Dec 2026): each name comes in letter by letter, and its
        // mark rises out of a hidden edge as the letters do; its line has the hero's short rise and fade.
        const names = q(cls(s.name)) as HTMLElement[]
        const split = names.map((n) => letters(n))
        const tl = gsap.timeline({
          scrollTrigger: { trigger: root.current, start: 'top 70%', toggleActions: 'play none none reverse' },
        })
        const marks = q(cls(s.glyph))
        gsap.set([...names, ...marks], { autoAlpha: 1 })
        const lines = q(cls(s.line))
        names.forEach((_, i) => {
          const at = i * 0.16
          tl.fromTo(marks[i] ?? [], FROM_LETTER, { ...RISE, duration: 0.95 }, at)
            .fromTo(split[i] ?? [], FROM_LETTER, { ...RISE }, at + 0.2)
            .fromTo(lines[i] ?? [], FROM_SMALL, { ...SMALL }, at + 0.55)
        })
      }

      return letTopoGo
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
            <p className={s.line} data-pillar-line>
              {item.line}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * The three marks are the user's own drawings (a tree, a dzong, a lotus in a hand; 21 Dec 2026), served from
 * /images/calm as pillar-*.svg. They are used as masks, so they take the text colour.
 */
function Glyph({ kind }: { kind: string }) {
  return (
    <span className={s.frame} aria-hidden>
      <span className={s.glyph} style={{ ['--mark' as string]: `url(/images/calm/pillar-${kind}.svg)` }} />
    </span>
  )
}
