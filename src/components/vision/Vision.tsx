'use client'

import { useRef } from 'react'

import { RevealText } from '@/components/dom/RevealText'
import { PillButton } from '@/components/ui/PillButton'
import { vision } from '@/content/home'
import { useGSAP } from '@/lib/gsap'
import { headerZone } from '@/lib/headerTheme'

import { drawTopo } from '../intro/topo'
import s from './Vision.module.css'

/**
 * The Vision, rebuilt from the third reference recording:
 *   script line, small caps, the title on one line, the rounded image, the quote. It follows the Welcome
 *   directly (His Majesty's National Day address after "Where nature and culture shape a mindful city").
 * The image is shown whole and still (BIG render rule).
 */
export function Vision() {
  const root = useRef<HTMLElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const draw = () => {
        const t = topo.current
        if (t) drawTopo(t, t.clientWidth, t.clientHeight, '246, 237, 211')
      }
      draw()
      window.addEventListener('resize', draw)

      // On the orange ground: the header stays light (cream text, white logo) over it.
      const offZone = headerZone(el, 'light')

      return () => {
        offZone()
        window.removeEventListener('resize', draw)
      }
    },
    { scope: root },
  )

  const img = vision.image
  return (
    <section ref={root} id="vision" className={s.vision} data-nav="solid">
      <canvas ref={topo} className={s.topo} aria-hidden />

      <div className={s.inner}>
        <p className={s.lead}>
          <span className={s.script}>{vision.script}</span>
          <span className={s.kicker}>{vision.kicker}</span>
        </p>
        <h2 className={s.title}>
          {vision.title.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </h2>

        <figure className={s.figure}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.src} width={img.width} height={img.height} alt={img.alt} loading="lazy" />
          <figcaption className={s.credit}>{img.credit}</figcaption>
        </figure>

        <blockquote className={s.quote}>
          <RevealText className={s.quoteText}>&ldquo;{vision.quote}&rdquo;</RevealText>
          <footer className={s.attribution}>{vision.attribution}</footer>
        </blockquote>

        <PillButton href={vision.cta.href} className={s.cta}>
          {vision.cta.label}
        </PillButton>
      </div>

    </section>
  )
}
