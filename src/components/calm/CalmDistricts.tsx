'use client'

import { useLenis } from 'lenis/react'
import { useEffect, useRef, useState } from 'react'

import { calm } from '@/content/home'
import { gsap, useGSAP } from '@/lib/gsap'
import type { Outline } from '@/lib/outline'

import { drawTopo } from '../intro/topo'
import { CalmDistrictDrawer } from './CalmDistrictDrawer'
import { between } from './districtSlide'
import { DISTRICTS_HANDOFF } from './motion'
import s from './CalmDistricts.module.css'

/** Phones: the map goes round the districts by itself; how long the highlight slides, and how long it rests on each
 *  (user, 22 Dec 2026), in seconds. */
const PHONE = '(max-width: 900px)'
const SLIDE = 0.9
const REST = 1
/** The rest in real seconds: phones play everything faster (lib/gsap.ts), the rest stays as long. */
const rest = () => REST * gsap.globalTimeline.timeScale()

const pct = (v: number, of: number) => `${(v / of) * 100}%`
const pad = (n: number) => String(n).padStart(2, '0')
/** Splits a district name into two lines at the word break closest to its middle. */
function twoLines(name: string): [string, string] {
  const words = name.split(' ')
  if (words.length < 2) return [name, '']
  let best = 1
  let diff = Infinity
  for (let k = 1; k < words.length; k++) {
    const d = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length)
    if (d < diff) {
      diff = d
      best = k
    }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')]
}

/**
 * The masterplan's six districts, after the masterplan card (17 Dec 2026). Started as a copy of the home page's
 * About (the sector map) so the calm version can change it freely; the home page keeps its own.
 *
 * Pinned while you scroll, one district at a time, from the first to the sixth (user, 20 Dec 2026: no line running
 * round the outline any more). The current district is shaded, only its own part of the outline turns yellow, a pin
 * marks it with its name above, the list on the left lights it up and its line shows on the right.
 *
 * Choosing a district (the list or the map) moves to it; scrolling goes on from there. Choosing the current one again
 * opens its drawer on the right (CalmDistrictDrawer).
 *
 * On phones the map slides by itself from one district to the next while the section is held, and a tap opens the
 * district's pop-up (the same drawer) at once; it rests while that is open (user, 22 Dec 2026).
 *
 * Its contents (data-enter) are brought in by the masterplan before it, once the card fills the screen.
 *   left: district list + area · centre: topo and the districts map · right: script, title, the district's line
 */
export function CalmDistricts({ outline }: { outline: Outline }) {
  const root = useRef<HTMLElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)
  const [open, setOpen] = useState<number | null>(null)
  const copy = calm.districts
  const [, , vbW, vbH] = outline.viewBox.split(/[\s,]+/).map(Number) as [number, number, number, number]
  const n = copy.stops.length
  const lenis = useLenis()
  const lenisRef = useRef(lenis)
  useEffect(() => {
    lenisRef.current = lenis
  }, [lenis])
  /** The district shown now, and the way to move to another (both set by the scroll script below). */
  const current = useRef(0)
  const goTo = useRef<(i: number) => void>(() => undefined)
  /** Phones: starts and stops the map going round by itself. */
  const auto = useRef<(on: boolean) => void>(() => undefined)
  const pick = (i: number) => {
    if (window.matchMedia(PHONE).matches) setOpen(i)
    else if (i === current.current) setOpen(i)
    else goTo.current(i)
  }

  // Phones: the map rests on the district whose pop-up is open.
  useEffect(() => {
    if (!window.matchMedia(PHONE).matches) return
    if (open !== null) goTo.current(open)
    auto.current(open === null)
  }, [open])

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const q = gsap.utils.selector(el)

      const draw = () => {
        const c = topo.current
        if (c) drawTopo(c, c.clientWidth, c.clientHeight, '246, 237, 211')
      }
      draw()
      window.addEventListener('resize', draw)

      const items = q(`.${s.stop}`)
      const areas = Array.from(el.querySelectorAll<SVGElement>('[data-area], [data-pin], [data-edge]'))
      const tag = el.querySelector(`.${s.tag}`) as HTMLElement
      const tagNum = el.querySelector<HTMLElement>('[data-tag-num]')
      const tagName = el.querySelector<HTMLElement>('[data-tag-name]')
      const body = el.querySelector<HTMLElement>(`.${s.body}`)
      let shown = -1
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      // The tag sits centred over its point and a little above it. Set here, not with the CSS translate property,
      // which GSAP's y tween below would take over (the tag then hung off to the right of its point).
      gsap.set(tag, { xPercent: -50, yPercent: -100 })

      // On narrow screens a tag near the edge would run off screen: slide it back inside a 12px margin (the
      // pointer stays over the district, see --nudge in the CSS).
      const nudgeTag = () => {
        tag.style.marginLeft = '0px'
        tag.style.setProperty('--nudge', '0px')
        const r = tag.getBoundingClientRect()
        const edge = 12
        const shift =
          r.left < edge
            ? edge - r.left
            : r.right > window.innerWidth - edge
              ? window.innerWidth - edge - r.right
              : 0
        if (!shift) return
        tag.style.marginLeft = `${shift}px`
        tag.style.setProperty('--nudge', `${shift}px`)
      }
      const phone = window.matchMedia(PHONE)
      const slides = el.querySelectorAll('[data-slide]')
      let slideTween: gsap.core.Tween | undefined
      const slideTo = (from: number, i: number) => {
        slideTween?.kill()
        const to = copy.areas[i]?.points ?? ''
        const put = (points: string) => slides.forEach((p) => p.setAttribute('points', points))
        if (!phone.matches || from < 0 || still) return put(to)
        const way = between(copy.areas[from]?.points ?? to, to)
        const at = { t: 0 }
        slideTween = gsap.to(at, {
          t: 1,
          duration: SLIDE,
          ease: 'power2.inOut',
          onUpdate: () => put(way(at.t)),
        })
      }
      const showStop = (i: number) => {
        if (i === shown) return
        const before = shown
        shown = i
        slideTo(before, i)
        current.current = i
        items.forEach((it, j) => {
          it.toggleAttribute('data-current', j === i)
          it.firstElementChild?.setAttribute('aria-current', String(j === i))
        })
        areas.forEach((a) =>
          a.toggleAttribute('data-current', Number(a.dataset.area ?? a.dataset.pin ?? a.dataset.edge) === i),
        )
        const [x, y] = copy.areas[i]?.at ?? [0, 0]
        const was = { left: tag.style.left, top: tag.style.top, marginLeft: tag.style.marginLeft || '0px' }
        const wasNudge = tag.style.getPropertyValue('--nudge') || '0px'
        if (tagNum) tagNum.textContent = pad(i + 1)
        if (tagName) tagName.textContent = twoLines(copy.stops[i] ?? '').join('\n')
        tag.style.left = pct(x, vbW)
        tag.style.top = pct(y, vbH)
        nudgeTag()
        if (phone.matches && before >= 0 && !still) {
          // the pin travels with the highlight, its new name fading in on the way
          gsap.fromTo(
            tag,
            { ...was, '--nudge': wasNudge },
            {
              left: tag.style.left,
              top: tag.style.top,
              marginLeft: tag.style.marginLeft,
              '--nudge': tag.style.getPropertyValue('--nudge'),
              autoAlpha: 1,
              y: 0,
              duration: SLIDE,
              ease: 'power2.inOut',
              overwrite: true,
            },
          )
          gsap.fromTo(
            tag.firstElementChild,
            { opacity: 0 },
            { opacity: 1, duration: SLIDE * 0.6, delay: SLIDE * 0.4, ease: 'sine.out', overwrite: true },
          )
          return
        }
        gsap.fromTo(
          tag,
          { autoAlpha: 0, y: -8 },
          { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out', overwrite: true },
        )
        // the district's line on the right follows
        if (body) {
          body.textContent = copy.sectors[i]?.text ?? ''
          gsap.fromTo(
            body,
            { autoAlpha: 0, y: 10 },
            { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out', overwrite: true },
          )
        }
      }

      // Scroll progress p (0..1) → the district: each holds an equal share. While moving to a chosen one, those passed
      // on the way are not shown.
      let target = -1
      const update = (p: number) => {
        if (phone.matches && shown >= 0) return // it goes round by itself
        const k = Math.min(n - 1, Math.floor(p * n))
        if (target >= 0 && k !== target) return
        target = -1
        showStop(k)
      }
      update(0)

      // ── After the last district: a plain dissolve into the investor numbers (CalmInvest). The contents fade,
      // then the terracotta ground fades evenly to the numbers' white (--veil), no moving edge. The numbers
      // block rises over this screen with a clear ground and only takes its white once landed, when the two
      // already match. (Was the home page's island dissolve, then a soft rising edge; both taken out at the
      // user's request, 17 Dec 2026.) ──
      const content = q('[data-enter]')
      let lastD = 0
      const fadeOut = (d: number) => {
        // (the contents are brought in by the masterplan: leave them alone until the fade starts, so the pin
        // taking over does not cut their entrance short)
        if (d > 0 || lastD > 0) {
          gsap.set(content, { autoAlpha: 1 - Math.min(1, d / 0.5) })
          // the ground: from a third of the way in, complete well before the end (the scrub lags a little)
          gsap.set(el, { '--veil': Math.min(1, Math.max(0, (d - 0.3) / 0.45)) })
        }
        lastD = d
      }

      // Phones: round and round while the section is held, one second on each, from the first.
      let next: gsap.core.Tween | undefined
      let held = false
      const go = (on: boolean) => {
        next?.kill()
        next = undefined
        if (!on || !held || still || !phone.matches) return
        const step = () => {
          showStop((shown + 1) % n)
          next = gsap.delayedCall(SLIDE + rest(), step)
        }
        next = gsap.delayedCall(rest(), step)
      }
      auto.current = go

      if (still) {
        // no pin: the first district shows; the list and the map change it
        goTo.current = showStop
      } else {
        // One pin: the districts take n × 55% of a screen of scrolling, the fade one more screen (the numbers
        // rising over it).
        // (phones: the map does not wait for the scroll, so it holds for one screen)
        const stopsLen = () => (phone.matches ? 1 : n * 0.55) * window.innerHeight
        // (with the plain scroll hand-off there is no fade screen: the pin ends on the last district)
        const fadeLen = () => (DISTRICTS_HANDOFF === 'dissolve' ? window.innerHeight : 0)
        const total = () => stopsLen() + fadeLen()
        const tween = gsap.to(
          { p: 0 },
          {
            p: 1,
            ease: 'none',
            onUpdate() {
              const px = this.targets()[0].p * total()
              update(Math.min(1, px / stopsLen()))
              if (DISTRICTS_HANDOFF === 'dissolve')
                fadeOut(Math.max(0, (px - stopsLen()) / window.innerHeight))
            },
            scrollTrigger: {
              trigger: el,
              start: 'top top',
              end: () => `+=${total()}`,
              scrub: 0.6,
              pin: true,
              invalidateOnRefresh: true,
              onToggle: (self) => {
                held = self.isActive
                if (held && phone.matches) showStop(0)
                go(held)
              },
            },
          },
        )

        let release = 0
        goTo.current = (i) => {
          const st = tween.scrollTrigger
          if (!st) return
          showStop(i)
          if (phone.matches) return
          target = i
          // if the visitor scrolls away before it arrives, the scroll decides again
          window.clearTimeout(release)
          release = window.setTimeout(() => (target = -1), 2200)
          const y = st.start + ((i + 0.5) / n) * stopsLen()
          if (lenisRef.current) lenisRef.current.scrollTo(y, { duration: 1.2 })
          else window.scrollTo({ top: y, behavior: 'smooth' })
        }
      }

      return () => {
        window.removeEventListener('resize', draw)
        next?.kill()
        slideTween?.kill()
      }
    },
    { scope: root },
  )

  return (
    <section ref={root} id="districts" className={s.about} data-nav="solid">
      {/* Left: the six districts, and which one you're at. Each opens its drawer. */}
      <div className={s.rail} data-enter>
        <ol className={s.stops}>
          {copy.stops.map((name, i) => (
            <li key={name} className={s.stop}>
              <button type="button" className={s.stopBtn} onClick={() => pick(i)}>
                <span className={s.marker} aria-hidden>
                  {i + 1}
                </span>
                <span className={s.stopName}>
                  {/* always two lines (user, 17 Dec 2026) */}
                  {twoLines(name)[0]}
                  <br />
                  {twoLines(name)[1]}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className={s.distance}>
          <span className={s.areaLabel}>{copy.area.label}</span>
          <span>
            <span className={s.count}>{copy.area.value.toLocaleString('en')}</span> {copy.area.unit}
          </span>
        </p>
        {/* no source line (user, 21 Dec 2026: no source text anywhere on the site); the copy stays in content */}
      </div>

      {/* Centre: topo map, the six districts, and the GMC boundary (assets/svg/gmc-outline.svg) */}
      <canvas ref={topo} className={s.topo} aria-hidden data-enter />
      <div className={s.map} style={{ aspectRatio: `${vbW} / ${vbH}` }} data-enter>
        <svg viewBox={outline.viewBox} fill="none">
          <defs>
            <clipPath id="calm-districts-clip">
              <path d={outline.boundary} />
            </clipPath>
            {copy.areas.map((a, i) => (
              <clipPath key={i} id={`calm-district-${i}`}>
                <polygon points={a.points} />
              </clipPath>
            ))}
          </defs>
          {/* The districts, kept inside the outline. A soft shade on the one reached, hovered or open. */}
          <g clipPath="url(#calm-districts-clip)">
            {copy.areas.map((a, i) => (
              <polygon
                key={i}
                className={s.area}
                points={a.points}
                data-area={i}
                data-open={open === i ? '' : undefined}
                onClick={() => pick(i)}
              >
                <title>{copy.stops[i]}</title>
              </polygon>
            ))}
          </g>
          <path className={s.base} d={outline.boundary} aria-hidden />
          {/* The current district's edge in yellow: the outline where the district has some of it, else its border */}
          {copy.areas.map((a, i) => (
            <g key={i} className={s.edge} data-edge={i} aria-hidden>
              <polygon points={a.points} clipPath="url(#calm-districts-clip)" />
              <path d={outline.boundary} clipPath={`url(#calm-district-${i})`} />
            </g>
          ))}
          {/* Phones: the one highlight that slides from district to district (its points are set by the script) */}
          <clipPath id="calm-district-slide">
            <polygon points={copy.areas[0]?.points} data-slide />
          </clipPath>
          <g className={s.slide} aria-hidden>
            <polygon points={copy.areas[0]?.points} clipPath="url(#calm-districts-clip)" data-slide />
            <path d={outline.boundary} clipPath="url(#calm-district-slide)" />
          </g>
          {/* each district's number, as in the reference plan */}
          {copy.areas.map((a, i) => (
            <g
              key={i}
              className={s.pin}
              data-pin={i}
              data-open={open === i ? '' : undefined}
              onClick={() => pick(i)}
              aria-hidden
            >
              <circle cx={a.at[0]} cy={a.at[1]} r={36} />
              <text x={a.at[0]} y={a.at[1]}>
                {i + 1}
              </text>
            </g>
          ))}
        </svg>
        {/* The pin on the current district, its name in plain text above (user, 20 Dec 2026: no box) */}
        <div className={s.tag}>
          <p className={s.tagBody} aria-live="polite">
            <span className={s.tagScript}>
              {copy.stopLabel} <span data-tag-num>01</span>
            </span>
            <span className={s.tagName} data-tag-name>
              {twoLines(copy.stops[0] ?? '').join('\n')}
            </span>
          </p>
          <svg className={s.mapPin} viewBox="0 0 20 28" aria-hidden>
            <path d="M10 27.5C10 27.5 19 16.2 19 10A9 9 0 1 0 1 10C1 16.2 10 27.5 10 27.5Z" />
            <circle cx="10" cy="10" r="3.2" />
          </svg>
        </div>
      </div>

      {/* Right: the Masterplan script, the title in river steps, and the district's line */}
      <div className={s.text} data-enter>
        <p className={s.kicker}>{copy.script}</p>
        <h2 className={s.heading} aria-label={copy.heading.join(' ')}>
          {copy.heading.map((line) => (
            <span key={line} aria-hidden>
              {line}
            </span>
          ))}
        </h2>
        <p className={s.body} aria-live="polite">
          {copy.sectors[0]?.text}
        </p>
      </div>

      <CalmDistrictDrawer open={open} onPick={setOpen} onClose={() => setOpen(null)} />
    </section>
  )
}
