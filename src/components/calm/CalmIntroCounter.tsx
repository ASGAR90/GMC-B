'use client'

import { useLenis } from 'lenis/react'
import { useEffect, useRef } from 'react'

import { calmIntro } from '@/content/home'
import { gsap } from '@/lib/gsap'
import { useExperience } from '@/lib/store'

import { pageReady } from '../intro/pageReady'
import s from './CalmIntroCounter.module.css'
import type { Motion } from './motion'
import { EI } from './steps/ease'
import { holdTopo } from './topoGround'

/**
 * The calm version's second preloader (kept, not shown), from the user's artifact "GMC preloader, counter" (21 Dec 2026): on burgundy a large
 * counter rolls from 0 to 100 in the corner while the story of the place passes through a small window in the middle.
 * Two changes, both the user's: the topo pattern lies behind it, as on the masterplan's burgundy, and at 100 no picture
 * grows to fill the screen: the hero rises over it straight away (CalmHero brings its own band and titles in).
 * The count waits at 86 until the page is ready, so 100 is true.
 */

/** When each picture comes in, and the count's steps as [value, time]; the last step, to 100, also waits for the page.
 *  All in milliseconds, from the artifact. */
const PICS = [100, 800, 1500, 2200, 2900]
const STEPS = [
  [0, 0],
  [21, 750],
  [43, 1450],
  [64, 2150],
  [86, 2850],
] as const
const FULL = 3500
const WIPE = 700
const ROLL = 680
const COL_DELAY = 60
/** From 100: a beat to read it, then everything on the burgundy fades. */
const HOLD = 850
const OUT = 320

const clamp = (x: number) => Math.min(1, Math.max(0, x))
const inOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2)
const outCubic = (x: number) => 1 - (1 - x) ** 3
const sine = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * x)

/** The digit of `v` in column `p` (0 = units), and whether that column shows at all. */
const digit = (v: number, p: number) => Math.floor(v / 10 ** p) % 10
const shows = (v: number, p: number) => p < String(v).length

const DIGITS = Array.from({ length: 20 }, (_, i) => i % 10)

export function CalmIntroCounter({ motion = 'v1' }: { motion?: Motion }) {
  const root = useRef<HTMLDivElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)
  const count = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLParagraphElement>(null)
  const foot = useRef<HTMLParagraphElement>(null)
  const lenis = useLenis()
  const phase = useExperience((st) => st.intro)

  // Hold the page still until the hero has landed.
  useEffect(() => {
    if (!lenis) return
    if (phase === 'done') lenis.start()
    else lenis.stop()
  }, [lenis, phase])

  useEffect(() => holdTopo(topo.current, '246, 237, 211'), [])

  useEffect(() => {
    const el = root.current
    const countEl = count.current
    const frameEl = frame.current
    const labelEl = label.current
    const footEl = foot.current
    const topoEl = topo.current
    if (!el || !countEl || !frameEl || !labelEl || !footEl) return
    const { setIntro, intro } = useExperience.getState()
    if (intro === 'done') return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const cols = Array.from(countEl.children) as HTMLElement[]
    const pics = Array.from(frameEl.children) as HTMLImageElement[]
    let alive = true
    let raf = 0
    let full = Infinity // when the count goes to 100
    let named = -1

    const counter = (t: number) => {
      const steps = [...STEPS, [100, full] as const]
      const i = steps.reduce((at, [, time], j) => (t >= time ? j : at), 0)
      const [v, t0] = steps[i]!
      const prev = steps[Math.max(0, i - 1)]![0]
      cols.forEach((col, j) => {
        const p = cols.length - 1 - j
        const e = i ? inOut(clamp((t - t0 - p * COL_DELAY) / ROLL)) : 1
        const a = shows(prev, p)
        const b = shows(v, p)
        const w = (a ? 1 : 0) + ((b ? 1 : 0) - (a ? 1 : 0)) * e
        const from = a ? digit(prev, p) : 0
        let d = (digit(v, p) - from + 10) % 10
        if (!d && i && a !== b) d = 10
        col.style.width = `${0.6 * w}em`
        col.style.opacity = String(w)
        ;(col.firstElementChild as HTMLElement).style.transform = `translateY(${-(from + d * e) * 1.15}em)`
      })
    }

    const draw = (t: number) => {
      counter(t)
      // each picture wipes up over the last, settling from a slight zoom
      pics.forEach((im, i) => {
        const since = t - PICS[i]!
        const e = inOut(clamp(since / WIPE))
        im.style.clipPath = `inset(${(1 - e) * 100}% 0 0 0)`
        im.style.transform = `scale(${1.18 - 0.18 * outCubic(clamp(since / (WIPE * 1.6)))})`
        im.style.visibility = e > 0 ? 'visible' : 'hidden'
      })
      // its name follows it
      const i = PICS.reduce((at, time, j) => (t >= time ? j : at), -1)
      const since = i < 0 ? 0 : t - PICS[i]!
      const turn = WIPE * 0.35
      if (i !== named && i >= 0 && since > turn) {
        labelEl.textContent = calmIntro.pictures[i]!.label
        named = i
      }
      const shown =
        i < 0
          ? 0
          : since <= turn
            ? named < 0
              ? 0
              : 1 - since / turn
            : sine(clamp((since - turn) / (WIPE * 0.5)))
      const left = 1 - sine(clamp((t - full - HOLD) / OUT))
      labelEl.style.opacity = String(shown * left)
      frameEl.style.opacity = String(left)
      footEl.style.opacity = String(0.7 * left)
      countEl.style.opacity = String(left)
      countEl.style.transform = `translateY(${-14 * (1 - left)}px)`
    }

    const finish = () => {
      if (!alive) return
      el.style.display = 'none'
      setIntro('done')
    }

    // The hero rises from the foot of the screen over the burgundy, with a clean edge.
    const land = () => {
      setIntro('reveal')
      if (reduced) {
        gsap.to(el, { autoAlpha: 0, duration: 0.4, onComplete: finish })
        return
      }
      const ease = motion === 'v2' ? EI : 'power3.inOut'
      const duration = motion === 'v2' ? 1.6 : 1.3
      gsap.to(topoEl, { y: () => -window.innerHeight * 0.18, duration, ease })
      gsap.fromTo(
        el,
        { clipPath: 'inset(0% 0% 0% 0%)' },
        { clipPath: 'inset(0% 0% 100% 0%)', duration, ease, onComplete: finish },
      )
    }

    setIntro('loading')
    let ready = false
    const loaded = pageReady().then(() => (ready = true))
    // the pictures first, but never for long
    const decoded = Promise.race([
      Promise.all(pics.map((im) => im.decode().catch(() => undefined))),
      new Promise((r) => setTimeout(r, 1500)),
    ])

    if (reduced) {
      // Nothing moves: the last picture and 100 once the page is ready, then a plain fade.
      Promise.all([loaded, decoded]).then(() => {
        if (!alive) return
        full = 0
        counter(1e6)
        pics.at(-1)!.style.visibility = 'visible'
        setTimeout(() => alive && land(), 600)
      })
    } else {
      decoded.then(() => {
        if (!alive) return
        const start = performance.now()
        const tick = () => {
          if (!alive) return
          const t = performance.now() - start
          if (full === Infinity && t >= FULL && ready) full = t
          draw(t)
          if (t >= full + HOLD + OUT) land()
          else raf = requestAnimationFrame(tick)
        }
        tick()
      })
    }

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      gsap.killTweensOf([el, topoEl])
    }
  }, [motion])

  return (
    <div ref={root} className={s.intro} aria-hidden={phase === 'done'} role="status" aria-label="Loading">
      <canvas ref={topo} className={s.topo} aria-hidden />
      <div ref={count} className={s.count} aria-hidden>
        {[2, 1, 0].map((p) => (
          <span key={p} className={s.col} style={p ? { width: 0, opacity: 0 } : undefined}>
            <span className={s.strip}>
              {DIGITS.map((d, i) => (
                <i key={i}>{d}</i>
              ))}
            </span>
          </span>
        ))}
      </div>
      <div ref={frame} className={s.frame} aria-hidden>
        {calmIntro.pictures.map((p) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p.src} src={p.src} alt="" />
        ))}
      </div>
      <p ref={label} className={s.label} aria-hidden />
      <p ref={foot} className={s.foot} aria-hidden>
        {calmIntro.foot}
      </p>
    </div>
  )
}
