'use client'

import { useRef } from 'react'

import { gsap, useGSAP, ScrollTrigger } from '@/lib/gsap'
import type { Outline } from '@/lib/outline'
import { useExperience } from '@/lib/store'

import s from './CalmMark.module.css'

/**
 * The calm version's line mark, fixed at the bottom middle for the whole page (after the user's reference
 * recording, 15 Dec 2026). It is the GMC outline the loader draws: a very faint copy shows the shape, and a
 * bright line traces it from the ring as you move down the page.
 *
 * It follows the scroll through the whole page (user, 16 Dec 2026): nothing is drawn on the hero, it grows a
 * little as each section comes in, and it is complete when the last section ends. A new section makes the page
 * longer, so the line re-divides by itself.
 */
export function CalmMark({ outline }: { outline: Outline }) {
  const root = useRef<HTMLDivElement>(null)
  const line = useRef<SVGPathElement>(null)

  useGSAP(
    () => {
      const path = line.current
      if (!path) return
      const length = path.getTotalLength()
      gsap.set(path, { strokeDasharray: length, strokeDashoffset: length })

      // How far down the page we are, 0 on the hero to 1 at the end of the last section.
      const progressAt = (y: number) => {
        const max = ScrollTrigger.maxScroll(window)
        return max > 0 ? Math.min(1, Math.max(0, y / max)) : 0
      }
      const draw = () =>
        gsap.to(path, {
          strokeDashoffset: length * (1 - progressAt(window.scrollY)),
          duration: 0.6,
          ease: 'power2.out',
          overwrite: true,
        })

      const st = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: draw, onRefresh: draw })

      // Arrives once the loader has gone.
      const show = () => gsap.to(root.current, { autoAlpha: 1, duration: 1, delay: 0.6, ease: 'power1.out' })
      if (useExperience.getState().intro !== 'loading') gsap.set(root.current, { autoAlpha: 1 })
      const unsub = useExperience.subscribe((now, before) => {
        if (before.intro === 'loading' && now.intro !== 'loading') show()
      })
      return () => {
        st.kill()
        unsub()
      }
    },
    { scope: root },
  )

  const [cx, cy] = outline.ring
  return (
    <div ref={root} className={s.mark} aria-hidden>
      <svg viewBox={outline.viewBox} fill="none" overflow="visible">
        <path className={s.ghost} d={outline.boundary} vectorEffect="non-scaling-stroke" />
        <path ref={line} className={s.line} d={outline.boundary} vectorEffect="non-scaling-stroke" />
        <circle className={s.ring} cx={cx} cy={cy} r={44} vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
}
