'use client'

import { useRef } from 'react'

import { PillButton } from '@/components/ui/PillButton'
import { zhabtog } from '@/content/home'
import { gsap, useGSAP } from '@/lib/gsap'
import { headerZone } from '@/lib/headerTheme'
import { tilt } from '@/lib/tilt'

import { drawTopo } from '../intro/topo'
import s from './Zhabtog.module.css'

/**
 * The people's project (layout from the nonprofit-site reference, copy from the Zhabtog panel):
 * a tall rounded photo on the left; on the right the script line, the big title, the quote and the call to join.
 * On desktop it then dissolves away into the Take part section underneath.
 */
export function Zhabtog() {
  const root = useRef<HTMLElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const q = gsap.utils.selector(el)
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      const draw = () => {
        const t = topo.current
        if (t) drawTopo(t, t.clientWidth, t.clientHeight)
      }
      draw()
      window.addEventListener('resize', draw)

      // Cream page: dark header while this section is under it. (It used to dissolve into the Take part
      // section, which now follows the Investor sectors; the FAQ, also cream, simply follows it.)
      const offZone = headerZone(el, 'dark')

      if (!reduced) {
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 70%', once: true } })
        tl.from(q(`.${s.photo}`), { autoAlpha: 0, y: 40, duration: 1.1, ease: 'power3.out' })
        tl.from(q(`.${s.text} > *`), { autoAlpha: 0, y: 28, duration: 0.9, ease: 'power3.out', stagger: 0.07 }, 0.15)
      }

      // Hover tilt on the photo.
      const offTilt = tilt(q(`.${s.photo}`), 5)

      return () => {
        offTilt()
        offZone()
        window.removeEventListener('resize', draw)
      }
    },
    { scope: root },
  )

  return (
    <section ref={root} id="zhabtog" className={s.zhabtog} data-nav="solid">
      <canvas ref={topo} className={s.topo} aria-hidden />

      <div className={s.inner}>
        <figure className={s.figure}>
          <div className={s.photo}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={zhabtog.image.src} alt={zhabtog.image.alt} loading="lazy" />
            <figcaption className={s.credit}>{zhabtog.image.credit}</figcaption>
          </div>
        </figure>

        <div className={s.text}>
          <p className={s.script}>{zhabtog.script}</p>
          <h2 className={s.title}>
            {zhabtog.title.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h2>
          <p className={s.place}>{zhabtog.place}</p>
          <blockquote className={s.quote}>
            <p>“{zhabtog.quote}”</p>
          </blockquote>
          <div className={s.actions}>
            <PillButton href={zhabtog.actions.primary.href}>{zhabtog.actions.primary.label}</PillButton>
          </div>
        </div>
      </div>
    </section>
  )
}
