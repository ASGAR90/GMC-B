'use client'

import { useRef, useState } from 'react'

import { calm } from '@/content/home'
import { gsap, useGSAP } from '@/lib/gsap'
import type { Outline } from '@/lib/outline'
import { pathUpTo, polyline } from '@/lib/pathPoints'

import { drawTopo } from '../intro/topo'
import { CalmDistrictDrawer } from './CalmDistrictDrawer'
import s from './CalmDistricts.module.css'

const pct = (v: number, of: number) => `${(v / of) * 100}%`
/** Ring radius, in the outline's viewBox units. */
const RING = 15
/** Share of each stop's scroll spent holding still before the line moves on. */
const HOLD = 0.35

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

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

/**
 * The masterplan's six districts, after the masterplan card (17 Dec 2026). Started as a copy of the home page's
 * About (the sector map) so the calm version can change it freely; the home page keeps its own.
 *
 * Pinned while you scroll. The yellow line runs around the GMC outline from the ring, as in the loader, and the
 * area counts up with it. The map is cut into the six districts (traced from the user's reference plan): the one
 * you have reached takes a soft shade and a tag over it, the list on the left lights it up, and its line shows on
 * the right, under the Masterplan script and the river title. Hovering a district shades it too.
 *
 * Choosing a district (the list or the map) opens its drawer on the right (CalmDistrictDrawer).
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

      const line = el.querySelector(`.${s.progress}`) as SVGPathElement
      const route = polyline(outline.boundary)
      const items = q(`.${s.stop}`)
      const areas = Array.from(el.querySelectorAll<SVGElement>('[data-area], [data-pin]'))
      const tag = el.querySelector(`.${s.tag}`) as HTMLElement
      const tagNum = el.querySelector<HTMLElement>('[data-tag-num]')
      const tagName = el.querySelector<HTMLElement>('[data-tag-name]')
      const count = el.querySelector(`.${s.count}`) as HTMLElement
      const body = el.querySelector<HTMLElement>(`.${s.body}`)
      let shown = -1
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
      const area = new Intl.NumberFormat('en')

      const showStop = (i: number) => {
        if (i === shown) return
        shown = i
        items.forEach((it, j) => {
          it.toggleAttribute('data-reached', j <= i)
          it.toggleAttribute('data-current', j === i)
        })
        areas.forEach((a) => a.toggleAttribute('data-current', Number(a.dataset.area ?? a.dataset.pin) === i))
        const [x, y] = copy.areas[i]?.at ?? [0, 0]
        if (tagNum) tagNum.textContent = pad(i + 1)
        if (tagName) tagName.textContent = copy.stops[i] ?? ''
        tag.style.left = pct(x, vbW)
        tag.style.top = pct(y, vbH)
        nudgeTag()
        gsap.fromTo(
          tag,
          { autoAlpha: 0, y: -6 },
          { autoAlpha: 1, y: -14, duration: 0.45, ease: 'power2.out', overwrite: true },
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

      // Scroll progress p (0..1) → where the line is: hold at stop k, then travel to stop k + 1.
      const update = (p: number) => {
        const x = Math.min(p, 0.99999) * n
        const k = Math.floor(x)
        const local = x - k
        const t = local < HOLD ? 0 : easeInOut((local - HOLD) / (1 - HOLD))
        const f = (k + t) / n
        line.setAttribute('d', pathUpTo(route, f))
        // The area counts up with the line and lands on the full figure when the outline closes.
        count.textContent = area.format(Math.round(copy.area.value * f))
        showStop(t > 0.97 ? Math.min(n - 1, k + 1) : k)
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

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (reduced) {
        gsap.to(
          { p: 0 },
          {
            p: 1,
            ease: 'none',
            onUpdate() {
              update(this.targets()[0].p)
            },
            scrollTrigger: { trigger: el, start: 'top 60%', once: true },
          },
        )
      } else {
        // One pin: the districts take n × 55% of a screen of scrolling, the fade one more screen (the numbers
        // rising over it).
        const stopsLen = () => n * 0.55 * window.innerHeight
        const total = () => stopsLen() + window.innerHeight
        gsap.to(
          { p: 0 },
          {
            p: 1,
            ease: 'none',
            onUpdate() {
              const px = this.targets()[0].p * total()
              update(Math.min(1, px / stopsLen()))
              fadeOut(Math.max(0, (px - stopsLen()) / window.innerHeight))
            },
            scrollTrigger: {
              trigger: el,
              start: 'top top',
              end: () => `+=${total()}`,
              scrub: 0.6,
              pin: true,
              invalidateOnRefresh: true,
            },
          },
        )
      }

      return () => {
        window.removeEventListener('resize', draw)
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
              <button
                type="button"
                className={s.stopBtn}
                aria-haspopup="dialog"
                aria-expanded={open === i}
                onClick={() => setOpen(i)}
              >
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
            <span className={s.count}>0</span> {copy.area.unit}
          </span>
        </p>
        <p className={s.source}>
          Source: {copy.area.source} · as of {copy.area.asOf}
        </p>
      </div>

      {/* Centre: topo map, the six districts, and the GMC boundary (assets/svg/gmc-outline.svg) */}
      <canvas ref={topo} className={s.topo} aria-hidden data-enter />
      <div className={s.map} style={{ aspectRatio: `${vbW} / ${vbH}` }} data-enter>
        <svg viewBox={outline.viewBox} fill="none">
          <defs>
            <clipPath id="calm-districts-clip">
              <path d={outline.boundary} />
            </clipPath>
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
                onClick={() => setOpen(i)}
              >
                <title>{copy.stops[i]}</title>
              </polygon>
            ))}
          </g>
          <path className={s.base} d={outline.boundary} aria-hidden />
          {/* drawn along the outline by the script (pathUpTo) */}
          <path className={s.progress} d="" aria-hidden />
          <circle className={s.ring} cx={outline.ring[0]} cy={outline.ring[1]} r={RING} aria-hidden />
          {/* each district's number, as in the reference plan */}
          {copy.areas.map((a, i) => (
            <g
              key={i}
              className={s.pin}
              data-pin={i}
              data-open={open === i ? '' : undefined}
              onClick={() => setOpen(i)}
              aria-hidden
            >
              <circle cx={a.at[0]} cy={a.at[1]} r={36} />
              <text x={a.at[0]} y={a.at[1]}>
                {i + 1}
              </text>
            </g>
          ))}
        </svg>
        {/* Floats over the district you have reached */}
        <div className={s.tag}>
          <p className={s.tagBody} aria-live="polite">
            <span className={s.tagScript}>
              {copy.stopLabel} <span data-tag-num>01</span>
            </span>
            <span className={s.tagName} data-tag-name>
              {copy.stops[0]}
            </span>
          </p>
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
