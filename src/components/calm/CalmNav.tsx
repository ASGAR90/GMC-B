'use client'

import { Fragment, useEffect, useRef } from 'react'

import { calm, header } from '@/content/home'
import { ScrollTrigger, useGSAP } from '@/lib/gsap'
import { useExperience } from '@/lib/store'

import s from './CalmNav.module.css'
import type { Motion } from './motion'
import { onStep } from './steps/deck'

/**
 * The calm version's navigation, after the user's reference recording (15 Dec 2026): no bar, no glass, no
 * coloured button. Since 17 Dec 2026: GMCA | Invest on the left, the (bigger) GMC logo in the middle with
 * "Gelephu / Mindfulness City" opening beside it from the second section on, and on the right one Menu button
 * with the previous version's two-bar icon. The logo is white over pictures and in colour over light
 * sections. The stupa that stood in the far corner is
 * hidden (16 Dec 2026, at the user's request; its styles stay in CalmNav.module.css).
 * Motion v1: it slides away while you scroll down and comes back on any scroll up, or near the top.
 * Motion v2 (17 Dec 2026): it fades away (350 ms ease-out) on a step forward and comes back on a step back or on
 * the hero; its colour changes over 0.5 s once the incoming section covers more than 96% of the screen (the
 * deck sets the tone).
 */
export function CalmNav({ motion = 'v1' }: { motion?: Motion }) {
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    if (motion === 'v2')
      return onStep((d) => {
        el.dataset.hidden = String(d.state > 0 && d.dir > 0 && !d.instant)
        el.dataset.named = String(d.state > 0)
      })
    let last = window.scrollY
    let raf = 0
    const update = () => {
      raf = 0
      const y = window.scrollY
      const dy = y - last
      if (y < window.innerHeight * 0.3 || dy < -2) el.dataset.hidden = 'false'
      else if (dy > 2) el.dataset.hidden = 'true'
      last = y
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [motion])

  // Arrives with the hero, once the loader has gone.
  useEffect(() => {
    const el = root.current
    if (!el) return
    if (useExperience.getState().intro !== 'loading') {
      el.dataset.ready = 'true'
      return
    }
    return useExperience.subscribe((st) => {
      if (st.intro !== 'loading') el.dataset.ready = 'true'
    })
  }, [])

  // On the hero the logo stands alone; once the second section comes up, the city's name opens out beside it
  // (and folds away again back on the hero).
  useGSAP(
    () => {
      const el = root.current
      const second = document.getElementById('welcome')
      if (motion !== 'v1' || !el || !second) return
      ScrollTrigger.create({
        trigger: second,
        start: 'top 50%',
        end: 'max',
        onToggle: (self) => {
          el.dataset.named = String(self.isActive)
        },
      })
    },
    { scope: root, dependencies: [motion] },
  )

  const { nav } = calm
  return (
    <header ref={root} className={s.nav} data-motion={motion} data-hidden="false" data-named="false">
      {/* Left: GMCA | Invest. */}
      <nav className={s.left} aria-label="Authority and invest">
        {nav.left.map((l, i) => (
          <Fragment key={l.href}>
            {i > 0 && <span className={s.divider} aria-hidden />}
            <a href={l.href}>{l.label}</a>
          </Fragment>
        ))}
      </nav>

      {/* The GMC logo in the middle; the city's name opens beside it from the second section on. */}
      <a className={s.brand} href="#top" aria-label={`${header.logoLabel}, back to the top`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.logo} src={header.logo} alt="" width={240} height={240} />
        <span className={s.tagline} aria-hidden>
          {nav.cityName.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </span>
      </a>

      {/* Right: Menu, with the previous version's icon (two bars, the lower one shorter; it grows on hover).
            The menu panel is not built yet. */}
      <button type="button" className={s.menu} aria-label={nav.menu}>
        <span className={s.menuWord} aria-hidden>
          {nav.menu}
        </span>
        <span className={s.bars} aria-hidden>
          <span />
          <span />
        </span>
      </button>
    </header>
  )
}
