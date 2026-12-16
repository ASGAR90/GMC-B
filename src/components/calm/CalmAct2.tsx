'use client'

import { useLenis } from 'lenis/react'
import { useEffect, useRef, useState } from 'react'

import { calm } from '@/content/home'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'

import { drawTopo } from '../intro/topo'
import { cls } from './cls'
import { darkWhile, setTone } from './tone'
import s from './CalmAct2.module.css'

/**
 * "GMC City now" (17 Dec 2026): what each part of the city looks like today beside what it will be. Laid out
 * after the user's recording (15 Dec 2026, 7.49.09 PM): the section holds still and scrolling moves one long
 * strip sideways, panels of different widths and grounds passing by. Content from the user's "Render ↔
 * Reality" draft.
 *
 * The strip: the opening (a cream statement panel beside a blurred picture with a maroon card), then for each
 * landmark two panels that fill the screen together: on white, a cream card set out like the vision (its number,
 * status and name above, today's two to four pictures in the middle, level with the render, "View the project" below;
 * the pictures are placeholders until real photos come) and the vision (the render whole, still, uncropped, on
 * maroon, credited); last a calm cream close with the dragon and the draft's words (user, 17 Dec 2026: today folded
 * into the landmark's card, the separate dark today panel and the card's mark and line gone). The maroon ground
 * and the close carry the faint topo map of the white sections.
 *
 * The switcher: minimal tabs at the bottom, one per landmark, from the moment the landmark's card comes in until the
 * close (not over the opening). Small capitals on a barely tinted ground, the others faded, the current one full
 * with a small square dot; each word drawn twice, dark over the light panels and light over the dark ones, so it
 * reads on every ground (user, 17 Dec 2026, after trying a solid bar). Arrow keys step back and forth. On phones,
 * the numbers. A Skip at its end (hidden, SHOW_SKIP) leaves the section for the next one.
 *
 * Phones and reduced motion: no sideways strip; the same panels stack down the page and the switcher stays.
 */
const SIDEWAYS = '(min-width: 901px) and (prefers-reduced-motion: no-preference)'

/**
 * How the landmarks are shown (user, 17 Dec 2026).
 *   'tabs': one landmark at a time, Project 108 first: its card, vision and today, then the close. The tabs swap the
 *     landmark in place (its words and pictures fade out on the same grounds and the next one's fade in), so the strip
 *     is short.
 *   'scroll': the earlier way, all five landmarks one after another along the strip, the tabs jumping along it. Kept
 *     whole to bring back: set this to 'scroll'.
 */
const LANDMARKS: 'tabs' | 'scroll' = 'tabs'

/**
 * The hold (user, 17 Dec 2026): when a landmark's card (with today's pictures) and its vision fill the screen
 * together, the strip rests there
 * for this many screens of scrolling (the tabs still swap the landmark while it rests), then goes on to the close.
 */
const HOLD = 1

/** Where the strip is (px moved left) after `scrolled` px of the section, resting HOLD screens at each hold. */
const stripAt = (scrolled: number, holds: number[], rest: number) => {
  let x = scrolled
  for (const at of holds) {
    if (x <= at) break
    x = Math.max(at, x - rest)
  }
  return x
}

/** Skip, at the end of the tabs (leaves the section for the masterplan): hidden 17 Dec 2026; true brings it back. */
const SHOW_SKIP = false

export function CalmAct2() {
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const switcher = useRef<HTMLElement>(null)
  // Tab mode: the landmark on show, and what to do once React has swapped it in.
  const [sel, setSel] = useState(0)
  const swapping = useRef(false)
  const pending = useRef<{ fadeIn?: boolean; go?: boolean } | null>(null)
  // the strip's resting places (px along it) and how far each rest lasts (px of scrolling), set on each refresh
  const rests = useRef<{ holds: number[]; rest: number }>({ holds: [], rest: 0 })
  const lenis = useLenis()
  const lenisRef = useRef(lenis)
  useEffect(() => {
    lenisRef.current = lenis
  }, [lenis])
  const { act2 } = calm

  // Scrolls to the start of a landmark's card. Sideways, scrolling down moves the strip left one pixel for one
  // pixel, so a card's place along the strip is its place down the page.
  const go = (i: number) => {
    const section = root.current
    const strip = track.current
    const card = strip?.querySelector<HTMLElement>(`[data-landmark="${i}"]`)
    if (!section || !strip || !card) return
    const top = section.getBoundingClientRect().top + window.scrollY
    // sideways, a place along the strip is that far down the section, plus every rest before it
    const along = Math.min(card.offsetLeft, strip.scrollWidth - window.innerWidth)
    const { holds, rest } = rests.current
    const y = window.matchMedia(SIDEWAYS).matches
      ? top + along + holds.filter((at) => at < along).length * rest
      : card.getBoundingClientRect().top + window.scrollY
    if (lenisRef.current) lenisRef.current.scrollTo(y, { duration: 1.6 })
    else window.scrollTo({ top: y, behavior: 'auto' })
  }

  // Tab mode. A landmark's three panels sit in one group; only the chosen group shows.
  const group = (i: number) => track.current?.querySelector<HTMLElement>(`[data-group="${i}"]`) ?? null
  // on screen: covering a third of it or more (a sliver at the edge does not count)
  const inView = (g: HTMLElement) => {
    const w = window.innerWidth
    const h = window.innerHeight
    const across = window.matchMedia(SIDEWAYS).matches
    const seen = Array.from(g.children).reduce((sum, p) => {
      const r = p.getBoundingClientRect()
      const part = across
        ? Math.min(r.right, w) - Math.max(r.left, 0)
        : Math.min(r.bottom, h) - Math.max(r.top, 0)
      return sum + Math.max(0, part)
    }, 0)
    return seen >= (across ? w : h) / 3
  }
  const fade = (g: HTMLElement, to: number, done: () => void) => {
    g.dataset.swapping = ''
    gsap.to(g, {
      '--fade': to,
      duration: to ? 0.6 : 0.35,
      ease: to ? 'power1.out' : 'power1.in',
      onComplete: () => {
        if (to) {
          delete g.dataset.swapping
          g.style.removeProperty('--fade')
        }
        done()
      },
    })
  }
  // Chooses a landmark. Where it is on screen, its words and pictures fade out and the chosen one's fade in, on the
  // same grounds; where it is not (still ahead, or passed), the chosen one is swapped in and the page moves to its card.
  const choose = (i: number) => {
    if (LANDMARKS === 'scroll') return go(i)
    const from = group(sel)
    const to = group(i)
    if (!from || !to || swapping.current) return
    const here = inView(from)
    if (i === sel) {
      if (!here) go(i)
      return
    }
    if (!here || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      pending.current = { go: !here }
      setSel(i)
      return
    }
    swapping.current = true
    fade(from, 0, () => {
      delete from.dataset.swapping
      from.style.removeProperty('--fade')
      to.dataset.swapping = ''
      to.style.setProperty('--fade', '0')
      pending.current = { fadeIn: true }
      setSel(i)
    })
  }
  useEffect(() => {
    const next = pending.current
    pending.current = null
    if (!next) return
    // the strip's length changes with the landmark (its render's shape, its number of photos)
    ScrollTrigger.refresh()
    const g = group(sel)
    if (next.fadeIn && g) fade(g, 1, () => (swapping.current = false))
    if (next.go) go(sel)
  }, [sel])

  // Skip: leaves the section for the one after it. Scrolling there would rush the whole strip past, so the screen
  // fades to the white the next section starts on, the page moves there at once, and the white fades away (the
  // same hand-off as between every section). With less motion it simply moves there.
  const skip = () => {
    const section = root.current
    const next = section?.nextElementSibling
    if (!section || !next) return
    const y = next.getBoundingClientRect().top + window.scrollY
    const move = () => {
      if (lenisRef.current) lenisRef.current.scrollTo(y, { immediate: true, force: true })
      else window.scrollTo({ top: y, behavior: 'auto' })
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      move()
      return
    }
    const veil = document.createElement('div')
    veil.className = s.skipVeil ?? ''
    document.body.append(veil)
    gsap
      .timeline({ onComplete: () => veil.remove() })
      .to(veil, { autoAlpha: 1, duration: 0.45, ease: 'power1.inOut' })
      .add(() => {
        move()
        ScrollTrigger.update()
      })
      .to(veil, { autoAlpha: 0, duration: 0.7, ease: 'power1.inOut' }, '+=0.15')
  }

  useGSAP(
    () => {
      const section = root.current
      const strip = track.current
      const bar = switcher.current
      if (!section || !strip || !bar) return
      const q = gsap.utils.selector(root)
      const offs: (() => void)[] = []
      const sideways = () => window.matchMedia(SIDEWAYS).matches
      const panels = q('[data-tone]') as HTMLElement[]
      const cards = q('[data-landmark]') as HTMLElement[]
      const end = q(`${cls(s.end)}`)[0] as HTMLElement
      const buttons = Array.from(bar.querySelectorAll<HTMLButtonElement>('[data-go]'))
      const layers = Array.from(bar.querySelectorAll<HTMLElement>('[data-layer]'))
      const clips = new Map<HTMLElement, string>()
      if (!cards[0] || !end) return

      // Sideways, the section is as tall as the strip is long beyond one screen, plus the screen it holds on, plus
      // the rests on each landmark + vision screen (the visible ones: one in tab mode, five in the full scroll).
      const dist = () => Math.max(0, strip.scrollWidth - window.innerWidth)
      const size = () => {
        const across = sideways() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const holds = across
          ? (q('[data-landmark]') as HTMLElement[])
              .filter((v) => v.offsetParent)
              .map((v) => Math.min(v.offsetLeft, dist()))
              .sort((a, b) => a - b)
          : []
        rests.current = { holds, rest: window.innerHeight * HOLD }
        section.style.height = sideways()
          ? `${dist() + window.innerHeight + holds.length * rests.current.rest}px`
          : ''
      }
      size()
      ScrollTrigger.addEventListener('refreshInit', size)

      // Which landmark is in view, whether the switcher shows, and the nav's tone from the panel under it.
      let current = -2
      let shown = false
      const update = () => {
        const w = window.innerWidth
        const h = window.innerHeight
        const across = sideways()
        const at = (el: HTMLElement) => {
          const r = el.getBoundingClientRect()
          return across ? r.left : r.top
        }
        const edge = across ? w : h
        let active = -1
        cards.forEach((card, i) => {
          if (at(card) <= edge * 0.5) active = i
        })
        // in tab mode the chosen tab is the current one (set by React), not the one scrolled to
        if (LANDMARKS === 'scroll' && active !== current) {
          current = active
          buttons.forEach((b, i) => {
            if (i === active) b.setAttribute('aria-current', 'true')
            else b.removeAttribute('aria-current')
          })
          layers.forEach((layer) =>
            layer.querySelectorAll<HTMLElement>(':scope > li > span').forEach((w, i) => {
              if (i === active) w.dataset.current = 'true'
              else delete w.dataset.current
            }),
          )
        }
        // shown once the (first) landmark's card comes in, until the close does; not over the opening
        const card =
          LANDMARKS === 'tabs'
            ? strip.querySelector<HTMLElement>('[data-group]:not([data-off]) [data-landmark]')
            : cards[0]
        const sectionBox = section.getBoundingClientRect()
        const show =
          !!card &&
          sectionBox.top < h * 0.5 &&
          sectionBox.bottom > h * 0.5 &&
          at(card) < edge * 0.8 &&
          at(end) > edge * 0.35
        if (show !== shown) {
          shown = show
          bar.dataset.show = show ? 'true' : 'false'
        }
        const boxes = panels.map((p) => ({ tone: p.dataset.tone, r: p.getBoundingClientRect() }))
        const toneAt = (x: number, y: number) =>
          boxes.find(({ r }) => r.left <= x && r.right > x && r.top <= y && r.bottom > y)?.tone
        const nav = toneAt(w / 2, 40)
        if (nav) setTone('calmNav', nav === 'light' ? 'dark' : 'light')
        // The tabs often span two or three panels: cut the dark words to the light panels behind them and the light
        // words to the dark ones.
        if (shown && layers[0]) {
          const o = layers[0].getBoundingClientRect()
          const paths = { light: '', dark: '' }
          boxes.forEach(({ tone, r }) => {
            if (tone !== 'light' && tone !== 'dark') return
            const x0 = Math.max(r.left, o.left) - o.left
            const x1 = Math.min(r.right, o.right) - o.left
            const y0 = Math.max(r.top, o.top) - o.top
            const y1 = Math.min(r.bottom, o.bottom) - o.top
            if (x1 <= x0 || y1 <= y0) return
            paths[tone] +=
              `M${x0.toFixed(1)} ${y0.toFixed(1)}H${x1.toFixed(1)}V${y1.toFixed(1)}H${x0.toFixed(1)}Z`
          })
          layers.forEach((layer) => {
            const d = paths[layer.dataset.layer === 'ink' ? 'light' : 'dark']
            const clip = d ? `path('${d}')` : 'inset(0 100% 0 0)'
            if (clips.get(layer) !== clip) {
              clips.set(layer, clip)
              layer.style.clipPath = clip
            }
          })
        }
      }

      ScrollTrigger.create({
        trigger: section,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: update,
        onToggle: (self) => {
          if (self.isActive) return update()
          setTone('calmNav', null)
          shown = false
          bar.dataset.show = 'false'
        },
      })
      // The nav takes its tone from this section only while the section is under it.
      ScrollTrigger.create({
        trigger: section,
        start: 'top top+=40',
        end: 'bottom top+=40',
        onToggle: (self) => {
          if (self.isActive) return update()
          setTone('calmNav', null)
        },
      })
      darkWhile(section, 'calmMark', 'top bottom-=60', 'bottom bottom-=60')

      // Motion only when the visitor has not asked for less. (A plain check, not gsap.matchMedia: its nested
      // contexts made GSAP's cleanup loop forever on hot reload, filling the dev overlay with errors.)
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // The strip: scrolling down slides it left, eased a little so it glides, and it rests on each vision + today
        // screen (HOLD). The slide itself stays even (the panels' entrances are timed along it); the scrolling is
        // mapped onto it, with the rests.
        const move = gsap.fromTo(
          strip,
          { x: 0 },
          { x: () => (sideways() ? -dist() : 0), ease: 'none', paused: true, onUpdate: update },
        )
        const place = (self: ScrollTrigger, smooth: boolean) => {
          const d = dist()
          const scrolled = self.progress * (self.end - self.start)
          const { holds, rest } = rests.current
          const p = d > 0 ? stripAt(scrolled, holds, rest) / d : 0
          if (smooth) gsap.to(move, { progress: p, duration: 0.6, ease: 'power3.out', overwrite: true })
          else move.progress(p)
        }
        ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => place(self, true),
          onRefresh: (self) => place(self, false),
        })
        const remeasure = () => move.invalidate()
        ScrollTrigger.addEventListener('refreshInit', remeasure)
        offs.push(() => ScrollTrigger.removeEventListener('refreshInit', remeasure))

        // Each of today's pictures drifts a little inside its frame as the strip passes. The renders never move.
        if (sideways()) {
          q(`${cls(s.landmark)}`).forEach((panel) => {
            ;(panel as HTMLElement).querySelectorAll(`${cls(s.shot)}`).forEach((img, k) => {
              const d = 4 + (k % 2) * 2
              gsap.fromTo(
                img,
                { xPercent: () => (sideways() ? d : 0) },
                {
                  xPercent: () => (sideways() ? -d : 0),
                  ease: 'none',
                  scrollTrigger: {
                    trigger: panel,
                    containerAnimation: move,
                    start: 'left right',
                    end: 'right left',
                    scrub: true,
                    invalidateOnRefresh: true,
                  },
                },
              )
            })
          })
        }

        // Every panel after the opening comes in the same way as the opening's words and card: as it slides in
        // from the right (or rises, when the panels stack), its words and pictures rise a little and fade in, one
        // after another, and they go back the same way when you scroll back. The renders and today's photos only
        // fade; they never move.
        const across = sideways()
        const enter = (panel: Element, rise: Element[], still: Element[] = []) => {
          const tl = gsap.timeline({
            paused: true,
            scrollTrigger: across
              ? {
                  trigger: panel,
                  containerAnimation: move,
                  start: 'left 72%',
                  toggleActions: 'play none none reverse',
                }
              : { trigger: panel, start: 'top 72%', toggleActions: 'play none none reverse' },
          })
          if (rise.length)
            tl.fromTo(
              rise,
              { y: 28, autoAlpha: 0 },
              { y: 0, autoAlpha: 1, duration: 1, ease: 'power2.out', stagger: 0.1 },
              0,
            )
          if (still.length)
            tl.fromTo(
              still,
              { autoAlpha: 0 },
              { autoAlpha: 1, duration: 1.2, ease: 'power2.out', stagger: 0.12 },
              0.1,
            )
        }
        const kids = (el: Element, sel: string) => Array.from(el.querySelectorAll(sel))
        q(`${cls(s.landmark)}`).forEach((panel) =>
          enter(
            panel,
            kids(panel, `${cls(s.sheet)} > :not(${cls(s.frames)})`),
            kids(panel, `${cls(s.sheet)} > ${cls(s.frames)} > li`),
          ),
        )
        q(`${cls(s.vision)}`).forEach((panel) =>
          enter(
            panel,
            kids(panel, `:scope > :not(${cls(s.render)})`),
            kids(panel, `:scope > ${cls(s.render)}`),
          ),
        )
        q(`${cls(s.end)}`).forEach((panel) => enter(panel, kids(panel, `${cls(s.endSide)} > *`)))

        // The opening: the picture settles slower than the section rises; the card and the words come up once
        // it lands.
        gsap.fromTo(
          q(`${cls(s.photo)} > img`),
          { yPercent: -10 },
          {
            yPercent: 0,
            ease: 'none',
            scrollTrigger: { trigger: section, start: 'top bottom', end: 'top top', scrub: true },
          },
        )
        gsap
          .timeline({
            paused: true,
            scrollTrigger: {
              trigger: section,
              start: 'top 40%',
              toggleActions: 'play none none reverse',
            },
          })
          .fromTo(
            q(`${cls(s.copy)} > *`),
            { y: 28, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 1, ease: 'power2.out', stagger: 0.1 },
            0,
          )
          .fromTo(
            q(`${cls(s.card)}`),
            { y: 60, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 1.2, ease: 'power3.out' },
            0.15,
          )
      }

      // The renders keep their size from their aspect ratio, so the strip's length is known before they load;
      // measure once more when everything is in, to be sure.
      // The topo map the white sections use, drawn once in light lines and laid behind the dark grounds as a
      // pattern.
      const topo = document.createElement('canvas')
      drawTopo(topo, 900, 700, '244, 239, 225')
      section.style.setProperty('--topo-light', `url(${topo.toDataURL('image/png')})`)

      const settle = () => ScrollTrigger.refresh()
      window.addEventListener('load', settle)

      return () => {
        offs.forEach((off) => off())
        ScrollTrigger.removeEventListener('refreshInit', size)
        window.removeEventListener('load', settle)
        section.style.height = ''
        setTone('calmNav', null)
      }
    },
    { scope: root },
  )

  // Arrow keys step through the landmarks while the switcher has focus.
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const bar = switcher.current
    const now = bar
      ? LANDMARKS === 'tabs'
        ? sel
        : Array.from(bar.querySelectorAll('[data-go]')).findIndex((b) => b.hasAttribute('aria-current'))
      : -1
    const next =
      e.key === 'ArrowRight'
        ? Math.min(act2.landmarks.length - 1, now + 1)
        : Math.max(0, now < 0 ? 0 : now - 1)
    choose(next)
    bar?.querySelectorAll<HTMLButtonElement>('[data-go]')[next]?.focus({ preventScroll: true })
  }

  return (
    <section data-step ref={root} id="act-2" className={s.act} aria-labelledby="calm-act2-title">
      <div className={s.sticky}>
        <div ref={track} className={s.track}>
          {/* The opening. */}
          <div className={s.panel} data-tone="light">
            <div className={s.backdrop} aria-hidden>
              {act2.backdrop.map((word, i) => (
                <span key={word} className={i % 2 ? s.backSans : s.backScript}>
                  {word}
                </span>
              ))}
            </div>
            <span className={`${s.corner} ${s.tl}`} aria-hidden />
            <span className={`${s.corner} ${s.tr}`} aria-hidden />
            <span className={`${s.corner} ${s.bl}`} aria-hidden />
            <span className={`${s.corner} ${s.br}`} aria-hidden />
            <div className={s.copy}>
              <h2 id="calm-act2-title" className={s.heading}>
                <span className={s.headingLead}>{act2.lead}</span>
                {act2.heading}
              </h2>
              <p className={s.statement}>{act2.statement}</p>
              {act2.body.map((para) => (
                <p key={para} className={s.body}>
                  {para}
                </p>
              ))}
            </div>
          </div>

          {/* Still part of the opening, so the nav keeps the tone it has over the statement. */}
          <div className={s.photo} data-tone="light">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={act2.background} alt="" />
            <div className={s.card}>
              <div className={s.cardTop}>
                <p className={s.note}>
                  {act2.card.left[0]}
                  <br />
                  {act2.card.left[1]}
                </p>
                <span className={s.dot} aria-hidden />
                <p className={`${s.note} ${s.noteRight}`}>
                  {act2.card.right[0]}
                  <br />
                  {act2.card.right[1]}
                </p>
              </div>
              <div className={s.window}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={act2.window.src} alt={act2.window.alt} />
              </div>
              <p className={s.title}>
                <span className={s.titleScript}>{act2.card.script}</span> {act2.card.title}
              </p>
              <p className={s.foot}>{act2.card.foot}</p>
            </div>
            {/* The four-lobed window: four circles round a square, in the window's own box. */}
            <svg width="0" height="0" aria-hidden style={{ position: 'absolute' }}>
              <clipPath id="calm-act2-window" clipPathUnits="objectBoundingBox">
                <circle cx="0.5" cy="0.25" r="0.25" />
                <circle cx="0.75" cy="0.5" r="0.25" />
                <circle cx="0.5" cy="0.75" r="0.25" />
                <circle cx="0.25" cy="0.5" r="0.25" />
                <rect x="0.25" y="0.25" width="0.5" height="0.5" />
              </clipPath>
            </svg>
          </div>

          {/* Each landmark's three panels, grouped (the group leaves the layout as it is); in tab mode only the chosen
              group shows. */}
          {act2.landmarks.map((l, i) => (
            <div
              key={l.id}
              className={s.group}
              data-group={i}
              data-off={LANDMARKS === 'tabs' && i !== sel ? '' : undefined}
            >
              {/* The landmark: its name, today's pictures (level with the render beside it), the way to the project. */}
              <article
                id={`gmc-${l.id}`}
                className={s.landmark}
                data-landmark={i}
                data-tone="light"
                aria-labelledby={`gmc-${l.id}-name`}
              >
                <div className={s.sheet}>
                  <div className={s.cardHead}>
                    <p className={s.kicker}>
                      {l.num} · {l.status ?? 'Status to come'}
                    </p>
                    <h3 id={`gmc-${l.id}-name`} className={s.name}>
                      {l.full ?? l.name}
                    </h3>
                    <p className={`${s.side} ${s.todayLabel}`}>
                      Today
                      {l.stage && <span className={s.stage}>{l.stage}</span>}
                    </p>
                  </div>
                  <ol className={s.frames} data-count={l.today.length} aria-label="Today">
                    {l.today.map((c, k) => (
                      <li key={c.src + k} className={s.frame}>
                        <span className={s.pic}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img className={s.shot} src={c.src} alt="" loading="lazy" />
                        </span>
                        {/* Under the picture (user, 16 Dec 2026): its date and phase number, and the percentage on
                            the right; the phase's description stays in the content, unshown. */}
                        <span className={s.cap}>
                          <span>
                            {c.date ?? 'Date to come'}
                            {c.phase && <span className={s.capPhase}>{c.phase.split(' · ')[0]}</span>}
                          </span>
                          {c.pct && <span className={s.pct}>{c.pct}</span>}
                        </span>
                      </li>
                    ))}
                  </ol>
                  <div className={s.cardFoot}>
                    <a className={s.cta} href={act2.end.link.href}>
                      <span className={s.ctaInner}>
                        <svg
                          className={s.loop}
                          viewBox="0 0 280 100"
                          fill="none"
                          preserveAspectRatio="none"
                          aria-hidden
                        >
                          <path
                            d="M142 7 C62 11 5 31 7 58 C9 85 88 97 158 92 C228 87 277 64 274 43 C271 27 233 19 196 17"
                            vectorEffect="non-scaling-stroke"
                          />
                        </svg>
                        <span className={s.ctaText}>View the project</span>
                      </span>
                    </a>
                  </div>
                </div>
              </article>

              {/* The vision: the render whole and still, credited. */}
              <figure className={s.vision} data-tone="dark">
                <p className={s.side}>The vision</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={s.render} src={l.render.src} alt={l.render.alt} loading="lazy" />
                <figcaption className={s.credit}>{l.render.credit || 'Render · credit to come'}</figcaption>
              </figure>
            </div>
          ))}

          {/* The close: a calm picture inset from the screen's edges, and over it, centred in white, the dragon,
              the draft's own words and the way to the full dossier. */}
          <div className={s.end} data-tone="light">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={s.endImage} src={act2.end.image.src} alt={act2.end.image.alt} loading="lazy" />
            <p className={s.endCredit}>{act2.end.image.credit}</p>
            <div className={s.endSide}>
              <span className={s.endMark} aria-hidden />
              <p className={s.endText}>{act2.end.text}</p>
              <a className={s.cta} href={act2.end.link.href}>
                <span className={s.ctaInner}>
                  <svg
                    className={s.loop}
                    viewBox="0 0 280 100"
                    fill="none"
                    preserveAspectRatio="none"
                    aria-hidden
                  >
                    <path
                      d="M142 7 C62 11 5 31 7 58 C9 85 88 97 158 92 C228 87 277 64 274 43 C271 27 233 19 196 17"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                  <span className={s.ctaText}>{act2.end.link.label}</span>
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* The switcher: jump to any landmark. */}
      <nav ref={switcher} className={s.switcher} aria-label="Landmarks" data-show="false" onKeyDown={onKey}>
        <div className={s.tabs}>
          <ol className={`${s.stops} ${s.hit}`}>
            {act2.landmarks.map((l, i) => (
              <li key={l.id}>
                <button
                  type="button"
                  className={s.stop}
                  data-go={i}
                  onClick={() => choose(i)}
                  aria-label={l.name}
                  aria-current={LANDMARKS === 'tabs' && i === sel ? 'true' : undefined}
                >
                  <span className={s.stopNum}>{l.num}</span>
                  <span className={s.stopName}>{l.name}</span>
                </button>
              </li>
            ))}
          </ol>
          {/* The words, drawn twice over the buttons: dark where a light panel is behind and light where a dark one
              is, each cut to its panels, so a word that spans two panels changes colour at the edge. */}
          {(['ink', 'paper'] as const).map((layer) => (
            <ol key={layer} className={`${s.stops} ${s[layer]}`} data-layer={layer} aria-hidden>
              {act2.landmarks.map((l, i) => (
                <li key={l.id}>
                  <span
                    className={s.stop}
                    data-current={LANDMARKS === 'tabs' && i === sel ? 'true' : undefined}
                  >
                    <span className={s.stopNum}>{l.num}</span>
                    <span className={s.stopName}>{l.name}</span>
                  </span>
                </li>
              ))}
            </ol>
          ))}
        </div>
        {SHOW_SKIP && (
          <>
            <span className={s.skipRule} aria-hidden />
            <button type="button" className={s.skip} onClick={skip} aria-label={act2.skip.label}>
              {act2.skip.text}
              <svg viewBox="0 0 12 12" aria-hidden>
                <path d="M6 1.5v8.5M2.5 6.5 6 10l3.5-3.5" />
              </svg>
            </button>
          </>
        )}
      </nav>
    </section>
  )
}
