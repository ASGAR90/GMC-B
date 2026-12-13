'use client'

import { useEffect, useRef } from 'react'

import { QUALITY, useExperience } from '@/lib/store'

import s from './Welcome.module.css'

/**
 * Written by Welcome's scroll timeline, read every frame here. bloom: how far the flower has opened (0..1);
 * turn: extra spin from the scroll (1 = half a turn).
 */
export const poppyState = { bloom: 0, turn: 0 }

/**
 * The blue poppy that floats up through the Welcome section, like the photo cards. Welcome.tsx moves the
 * wrapper (bottom-middle → up and out with the scroll) and sets the bloom; this only draws the flower.
 * three.js loads on first need, and frames are drawn only while the flower is on screen.
 * Quality tier 0 (no WebGL) gets no flower.
 */
export function WelcomePoppy() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const tier = useExperience((st) => st.tier)
  const reduced = useExperience((st) => st.reducedMotion)

  useEffect(() => {
    const el = canvas.current
    if (!el || tier === null || tier === 0) return
    const q = QUALITY[tier]
    let poppy: ReturnType<(typeof import('./poppy'))['createPoppy']> | null = null
    let raf = 0
    let visible = false
    let disposed = false
    const t0 = performance.now()

    const frame = (now: number) => {
      raf = visible && !reduced ? requestAnimationFrame(frame) : 0
      poppy?.render((now - t0) / 1000, reduced ? 1 : poppyState.bloom, reduced ? 0 : poppyState.turn, reduced)
    }
    const start = () => {
      if (!raf && poppy) raf = requestAnimationFrame(frame)
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting
      if (!visible) return
      if (poppy) return start()
      void import('./poppy').then(({ createPoppy }) => {
        if (disposed || poppy) return
        poppy = createPoppy(el, { maxDpr: q.dpr[1], antialias: q.antialias })
        start()
      })
    })
    io.observe(el)
    const ro = new ResizeObserver(() => {
      poppy?.resize()
      start()
    })
    ro.observe(el)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      poppy?.dispose()
    }
  }, [tier, reduced])

  return (
    <div className={s.poppy} aria-hidden>
      <div className={s.poppyFloat}>
        <canvas ref={canvas} className={s.poppyCanvas} />
      </div>
    </div>
  )
}
