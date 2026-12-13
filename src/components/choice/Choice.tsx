'use client'

import { useLenis } from 'lenis/react'
import { useEffect, useRef } from 'react'

import pill from '@/components/ui/PillButton.module.css'
import { choice } from '@/content/home'
import { gsap, useGSAP } from '@/lib/gsap'
import { setNav } from '@/lib/headerSurface'
import { headerZone } from '@/lib/headerTheme'

import { drawTopo } from '../intro/topo'
import s from './Choice.module.css'

/**
 * The choice, between the King's address and About: a split screen.
 *   Explore (left, or top on phones): just keep scrolling. The section pins and Explore widens until it
 *   fills the screen with the title in the middle and holds; then About scrolls up over it from the
 *   bottom while the picture and title fade away (no empty screen between the two).
 *   Clicking it does the same scroll for you.
 *   Experience (right, or bottom): a link to "#map", so clicking it opens the 3D map layer (MapOverlay).
 * On screens that hover, the half under the pointer widens a little and its picture slowly zooms.
 * Everything moves through CSS variables on the section: --split (Explore's share, 50–100%), --take (0–1,
 * how far Explore has taken over) and --out (0–1, the fade as About arrives).
 */
export function Choice() {
  const root = useRef<HTMLElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)
  const explore = useRef<HTMLDivElement>(null)
  const experience = useRef<HTMLAnchorElement>(null)
  const lenis = useLenis()
  const lenisRef = useRef(lenis)
  useEffect(() => {
    lenisRef.current = lenis
  }, [lenis])
  const ex = choice.explore
  const xp = choice.experience

  useGSAP(
    () => {
      const el = root.current
      const left = explore.current
      const right = experience.current
      if (!el || !left || !right) return
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      const draw = () => {
        const t = topo.current
        if (t) drawTopo(t, t.clientWidth, t.clientHeight, '246, 237, 211')
      }
      draw()
      window.addEventListener('resize', draw)
      const offZone = headerZone(el, 'light')

      // take: 0..1, Explore taking over · lean: -1..1, the hover (Explore = 1, Experience = -1)
      // out: 0..1, the section fading away as About comes up over it
      const st = { take: 0, lean: 0, out: 0 }
      const render = () => {
        const split = 50 + 50 * st.take + 7 * st.lean * (1 - st.take)
        el.style.setProperty('--split', `${split}%`)
        el.style.setProperty('--take', st.take.toFixed(4))
        el.style.setProperty('--out', st.out.toFixed(4))
        // header: glass over the pictures the whole way (About sets its own once it arrives)
        setNav(el, 'glass')
      }
      render()

      let pinEnd = 0
      if (!reduced) {
        // Pinned: Explore widens until its picture fills the screen, with the title in the middle (its text
        // and cue fade, the title stays), then holds there a moment.
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: () => `+=${window.innerHeight * 1.2}`,
            scrub: 0.5,
            pin: true,
            invalidateOnRefresh: true,
            onRefresh: (self) => (pinEnd = self.end),
          },
        })
        tl.to(st, { take: 1, duration: 0.7, ease: 'power1.inOut', onUpdate: render })
        tl.to({}, { duration: 0.3 })
        pinEnd = tl.scrollTrigger?.end ?? 0

        // Let go: About scrolls up over it from the bottom while the picture and the title fade away, so
        // the page moves straight from one to the other with no empty screen between.
        gsap.to(st, {
          out: 1,
          ease: 'none',
          onUpdate: render,
          scrollTrigger: {
            trigger: el,
            start: () => pinEnd,
            end: () => pinEnd + window.innerHeight * 0.85,
            scrub: 0.4,
            invalidateOnRefresh: true,
          },
        })
      }

      // Hover lean, only where there is a real pointer to hover with.
      const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
      const leanTo = gsap.quickTo(st, 'lean', { duration: 0.8, ease: 'power3.out', onUpdate: render })
      const onLeft = () => canHover && leanTo(1)
      const onRight = () => canHover && leanTo(-1)
      const onOut = () => canHover && leanTo(0)
      left.addEventListener('pointerenter', onLeft)
      right.addEventListener('pointerenter', onRight)
      el.addEventListener('pointerleave', onOut)

      // Clicking Explore scrolls through the take-over for you.
      const onExplore = (e: MouseEvent) => {
        if ((e.target as Element).closest('a')) return
        const y = reduced || !pinEnd ? el.offsetTop + el.offsetHeight : pinEnd + 1
        if (lenisRef.current) lenisRef.current.scrollTo(y, { duration: 1.6 })
        else window.scrollTo({ top: y, behavior: 'smooth' })
      }
      left.addEventListener('click', onExplore)

      return () => {
        offZone()
        window.removeEventListener('resize', draw)
        left.removeEventListener('pointerenter', onLeft)
        right.removeEventListener('pointerenter', onRight)
        el.removeEventListener('pointerleave', onOut)
        left.removeEventListener('click', onExplore)
      }
    },
    { scope: root },
  )

  return (
    <section ref={root} id="explore" className={s.choice} data-nav="glass" aria-label="Explore or experience GMC">
      {/* The orange ground Explore fades into, and About continues. */}
      <canvas ref={topo} className={s.topo} aria-hidden />

      <a ref={experience} href={xp.href} className={`${s.half} ${s.experience}`} aria-label={`${xp.script}: ${xp.cta}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.img} src={xp.image} alt="" loading="lazy" />
        <span className={s.shade} aria-hidden />
        <span className={s.copy}>
          <span className={s.lead}>
            <span className={s.script}>{xp.script}</span>
          </span>
          <span className={s.title}>
            {xp.title.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </span>
          <span className={s.body}>{xp.body}</span>
          <span className={`${pill.btn} ${pill.primary} ${s.cta}`}>
            <span>{xp.cta}</span>
          </span>
        </span>
      </a>

      <div ref={explore} className={`${s.half} ${s.explore}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.img} src={ex.image} alt="" loading="lazy" />
        <span className={s.shade} aria-hidden />
        <div className={s.copy}>
          <p className={s.lead}>
            <span className={s.script}>{ex.script}</span>
          </p>
          <h2 className={s.title}>
            {ex.title.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h2>
          <p className={s.body}>{ex.body}</p>
          <button type="button" className={s.cue}>
            <span className={s.cueLabel}>{ex.cue}</span>
            <span className={s.chevrons} aria-hidden>
              <svg viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 2l4 4 4-4" />
              </svg>
              <svg viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 2l4 4 4-4" />
              </svg>
            </span>
          </button>
        </div>
      </div>

      {/* The seam between the two halves. */}
      <span className={s.seam} aria-hidden />
    </section>
  )
}
