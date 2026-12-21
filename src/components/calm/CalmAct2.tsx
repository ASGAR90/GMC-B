'use client'

import { useLenis } from 'lenis/react'
import { useEffect, useRef } from 'react'

import { calm } from '@/content/home'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'

import { drawTopo } from '../intro/topo'
import { CalmButton } from './CalmButton'
import { CalmProjects, projectTop } from './CalmProjects'
import { cls } from './cls'
import { BAND, FROM_LETTER, FROM_SMALL, letters, OPEN } from './heroEntrance'
import { LINES, SAMPLE_DATES, SAMPLE_PCT } from './projects'
import { darkWhile, setTone } from './tone'
import s from './CalmAct2.module.css'

/**
 * "GMC City now" (17 Dec 2026): what each part of the city looks like today beside what it will be. Content from
 * the user's "Render ↔ Reality" draft.
 *
 * Set out like the working demo in the feedback (07 GMC City Now, user, 17 Dec 2026):
 *   The opening: one full screen that scrolls up like any other: the cream statement panel with its four frets
 *     beside the blurred picture with the maroon card.
 *   The slider: then the strip rises from below with a progress bar along its top, holds, and scrolling moves it
 *     sideways: every landmark in turn (its cream card with today's pictures, then its vision on maroon: the panels
 *     as they were) and last the close. The bar: one low-opacity burgundy hairline that fills as you scroll, a
 *     small diamond and the name for each landmark, the passed ones outlined and the current one solid; the names
 *     take you to their landmark. It follows the nav: when the nav comes down (on a scroll up) the bar moves under
 *     it.
 *   (Tried the same day: the opening on the strip too, the slider coming in sideways; taken back. Before that: one
 *   landmark at a time behind tabs at the bottom; the earlier file is in git, ddb5694 and after.)
 *
 * Phones and reduced motion: no sideways strip; the same panels stack down the page, without the bar.
 */
/** The strip that moves sideways with its progress bar and its close: hidden 20 Dec 2026, when the river timeline
 *  (CalmProjects) took its place at the user's request. Its code and styles stay; true brings it back instead of the
 *  timeline. */
const SHOW_STRIP: boolean = false

/** The cream statement panel beside the picture: hidden 21 Dec 2026, when the user put the city from the air over the
 *  whole screen with the title on the maroon card. true brings the panel (and the blurred picture) back. */
const SHOW_PANEL: boolean = false

/** Where the projects' river comes in: from the picture's river, when the picture covers the screen. */
const RIVER_SOURCE = SHOW_PANEL
  ? undefined
  : { at: calm.act2.full.riverAt, aspect: calm.act2.full.aspect, gap: 0 }

const SIDEWAYS = '(min-width: 901px) and (prefers-reduced-motion: no-preference)'

/** The picture cut to the width of the pillars above it: from the left edge of Nature's words, and as far in on the
 *  right, so it stays centred. */
function pillarsClip(photo: HTMLElement) {
  const first = document.querySelector('[data-pillar-line]')
  if (!first) return 'inset(0% 0px 0px 0px)'
  const words = document.createRange()
  words.selectNodeContents(first)
  const side = Math.round(words.getBoundingClientRect().left - photo.getBoundingClientRect().left)
  return `inset(0% ${Math.max(0, side)}px 0px ${Math.max(0, side)}px)`
}

export function CalmAct2() {
  const root = useRef<HTMLElement>(null)
  const story = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const prog = useRef<HTMLDivElement>(null)
  const lenis = useLenis()
  const lenisRef = useRef(lenis)
  useEffect(() => {
    lenisRef.current = lenis
  }, [lenis])
  const { act2 } = calm
  const count = act2.landmarks.length

  // Scrolls to a landmark's card. Sideways, scrolling down moves the strip left one pixel for one pixel, so a
  // card's place along the strip is its place down the slider.
  const go = (i: number) => {
    if (!SHOW_STRIP) {
      const project = root.current?.querySelectorAll<HTMLElement>('[data-project]')[i]
      if (!project) return
      if (lenisRef.current) lenisRef.current.scrollTo(projectTop(project), { duration: 1.6 })
      else window.scrollTo({ top: projectTop(project), behavior: 'auto' })
      return
    }
    const box = story.current
    const strip = track.current
    const card = strip?.querySelector<HTMLElement>(`[data-landmark="${i}"]`)
    if (!box || !strip || !card) return
    const top = box.getBoundingClientRect().top + window.scrollY
    // measured against the strip (offsetLeft would count from the card's group, which can be positioned)
    const left = card.getBoundingClientRect().left - strip.getBoundingClientRect().left
    const y = window.matchMedia(SIDEWAYS).matches
      ? top + Math.min(left, strip.scrollWidth - window.innerWidth)
      : card.getBoundingClientRect().top + window.scrollY
    if (lenisRef.current) lenisRef.current.scrollTo(y, { duration: 1.6 })
    else window.scrollTo({ top: y, behavior: 'auto' })
  }

  // The opening, on its own so it plays with or without the strip.
  useGSAP(
    () => {
      const section = root.current
      if (!section) return
      const q = gsap.utils.selector(root)
      if (!SHOW_STRIP) {
        // on cream the nav and the line mark stay dark (without the panel, only once past the picture)
        const cream = SHOW_PANEL ? section : section.querySelector(`${cls(s.intro)} + *`)
        darkWhile(cream, 'calmNav', 'top top+=40', 'bottom top+=40')
        darkWhile(cream, 'calmMark', 'top bottom-=60', 'bottom bottom-=60')
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      // Without the panel (21 Dec 2026): the hero's own transition (CalmHero.tsx). The picture scrolls up as wide as the
      // three pillars above it (Nature to Compassion), the card already on it as a band; then, on the same scroll, the
      // picture opens to the whole screen (a clip: the picture itself never moves) and the card opens with it, its words
      // coming in on the way, so both are whole as the section lands.
      if (!SHOW_PANEL) {
        const photo = q(cls(s.photo))[0] as HTMLElement
        const card = q(cls(s.card))
        const title = letters(q(cls(s.title))[0])
        const notes = q(`${cls(s.cardTop)} > *`)
        // everything starts in its place before the scroll reaches it (a staggered part would show until its turn)
        gsap.set(card, { autoAlpha: 1 })
        gsap.set(title, FROM_LETTER)
        gsap.set(notes, FROM_SMALL)
        const rise = { yPercent: 0, duration: 0.3, ease: 'power2.out', stagger: { amount: 0.22 } }
        const small = { y: 0, autoAlpha: 1, duration: 0.3, ease: 'sine.out' }
        gsap
          .timeline({
            scrollTrigger: {
              trigger: section,
              start: 'top 62%',
              end: 'top 2%',
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
          })
          .fromTo(photo, { clipPath: () => pillarsClip(photo) }, { ...OPEN, duration: 1 }, 0)
          // open past its edges, so its shadow shows
          .fromTo(card, BAND, { ...OPEN, clipPath: 'inset(-20% -80px -20% -80px)', duration: 0.9 }, 0)
          .fromTo(title, FROM_LETTER, rise, 0.3)
          .fromTo(notes, FROM_SMALL, { ...small, stagger: 0.05 }, 0.6)
        return
      }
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
    },
    { scope: root },
  )

  useGSAP(
    () => {
      const section = root.current
      const box = story.current
      const strip = track.current
      const bar = prog.current
      if (!section || !box || !strip || !bar) return
      const q = gsap.utils.selector(root)
      const offs: (() => void)[] = []
      const sideways = () => window.matchMedia(SIDEWAYS).matches
      const panels = q('[data-tone]') as HTMLElement[]
      const cards = q('[data-landmark]') as HTMLElement[]
      const fill = bar.querySelector<HTMLElement>('[data-fill]')
      const marks = Array.from(bar.querySelectorAll<HTMLElement>('[data-mark]'))
      const names = Array.from(bar.querySelectorAll<HTMLElement>('[data-name]'))
      if (!cards[0] || !fill) return

      // Sideways, the slider is as tall as the strip is long beyond one screen, plus the screen it holds on.
      const dist = () => Math.max(0, strip.scrollWidth - window.innerWidth)
      // where each landmark's card starts along the strip (px moved), for the bar's diamonds
      let stops: number[] = []
      const size = () => {
        box.style.height = sideways() ? `${dist() + window.innerHeight}px` : ''
        stops = cards.map((c) => Math.min(c.offsetLeft, dist()))
      }
      size()
      ScrollTrigger.addEventListener('refreshInit', size)

      // The bar: the hairline fills from one diamond to the next as each landmark's card arrives; the landmarks
      // passed are outlined darker, the current one solid.
      let current = -1
      const mark = (moved: number) => {
        let k = 0
        while (k < stops.length - 1 && moved >= stops[k + 1]!) k++
        const a = stops[k] ?? 0
        const b = stops[k + 1] ?? a
        const part = b > a ? Math.min(1, Math.max(0, (moved - a) / (b - a))) : moved >= a ? 1 : 0
        const span = Math.max(1, stops.length - 1)
        fill.style.transform = `scaleX(${Math.min(1, (k + part) / span)})`
        // the current landmark: the last whose card has reached the middle of the screen
        let now = 0
        cards.forEach((c, i) => {
          if (c.getBoundingClientRect().left <= window.innerWidth * 0.5) now = i
        })
        if (now !== current) {
          current = now
          marks.forEach((m, i) => {
            m.dataset.on = i <= now ? 'true' : 'false'
            m.dataset.current = i === now ? 'true' : 'false'
          })
          names.forEach((n, i) => (n.dataset.current = i === now ? 'true' : 'false'))
        }
      }

      // The nav's tone from the panel (or the bar) under it.
      const update = () => {
        const boxes = panels.map((p) => ({ tone: p.dataset.tone, r: p.getBoundingClientRect() }))
        const nav = boxes.find(
          ({ r }) =>
            r.left <= window.innerWidth / 2 &&
            r.right > window.innerWidth / 2 &&
            r.top <= 40 &&
            r.bottom > 40,
        )?.tone
        if (nav) setTone('calmNav', nav === 'light' ? 'dark' : 'light')
      }
      ScrollTrigger.create({
        trigger: section,
        start: 'top top+=40',
        end: 'bottom top+=40',
        onUpdate: update,
        onToggle: (self) => {
          if (self.isActive) return update()
          setTone('calmNav', null)
        },
      })
      darkWhile(section, 'calmMark', 'top bottom-=60', 'bottom bottom-=60')

      // The bar sits under the nav while the nav is down (it comes down on a scroll up and goes on a scroll down).
      const nav = document.querySelector<HTMLElement>('[data-bar].fixed, [data-bar][class*="fixed"]')
      const follow = () => {
        const r = nav?.getBoundingClientRect()
        const down = !!r && getComputedStyle(nav!).visibility !== 'hidden' && r.bottom > 1
        bar.style.setProperty('--under', `${down ? Math.round(r!.bottom) : 0}px`)
      }
      gsap.ticker.add(follow)
      offs.push(() => gsap.ticker.remove(follow))

      // Motion only when the visitor has not asked for less. (A plain check, not gsap.matchMedia: its nested
      // contexts made GSAP's cleanup loop forever on hot reload, filling the dev overlay with errors.)
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // The strip: once the slider reaches the top it holds, and scrolling down slides the strip left, eased a
        // little so it glides.
        const move = gsap.fromTo(
          strip,
          { x: 0 },
          { x: () => (sideways() ? -dist() : 0), ease: 'none', paused: true },
        )
        const place = (self: ScrollTrigger, smooth: boolean) => {
          const d = dist()
          const p = d > 0 ? Math.min(1, (self.progress * (self.end - self.start)) / d) : 0
          if (smooth)
            gsap.to(move, {
              progress: p,
              duration: 0.6,
              ease: 'power3.out',
              overwrite: true,
              onUpdate: () => mark(move.progress() * d),
            })
          else {
            move.progress(p)
            mark(p * d)
          }
        }
        ScrollTrigger.create({
          trigger: box,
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

        // Every panel in the strip comes in the same way as the opening's words and card: as it slides in from the
        // right (or rises, when the panels stack), its words and pictures rise a little and fade in, one after
        // another, and they go back the same way when you scroll back. The renders and today's photos only fade;
        // they never move.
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
      }

      // The topo map the white sections use, drawn once in light lines and laid behind the dark grounds as a
      // pattern.
      const topo = document.createElement('canvas')
      drawTopo(topo, 900, 700, '244, 239, 225')
      section.style.setProperty('--topo-light', `url(${topo.toDataURL('image/png')})`)

      // The renders keep their size from their aspect ratio, so the strip's length is known before they load;
      // measure once more when everything is in, to be sure.
      const settle = () => ScrollTrigger.refresh()
      window.addEventListener('load', settle)

      return () => {
        offs.forEach((off) => off())
        ScrollTrigger.removeEventListener('refreshInit', size)
        window.removeEventListener('load', settle)
        box.style.height = ''
        setTone('calmNav', null)
      }
    },
    { scope: root },
  )

  return (
    <section data-step ref={root} id="act-2" className={s.act} aria-labelledby="calm-act2-title">
      {/* The opening: one screen, scrolling up like any other. */}
      <div className={s.intro} data-full={!SHOW_PANEL || undefined}>
        {/* The opening. */}
        {SHOW_PANEL && (
          <div className={s.panel} data-tone="light">
            <span className={`${s.corner} ${s.tl}`} aria-hidden />
            <span className={`${s.corner} ${s.tr}`} aria-hidden />
            <span className={`${s.corner} ${s.bl}`} aria-hidden />
            <span className={`${s.corner} ${s.br}`} aria-hidden />
            <div className={s.copy}>
              <h2 id="calm-act2-title" className={s.heading}>
                <span className={s.headingLead}>{act2.lead}</span>
                {act2.heading.map((line, i) => (
                  <span key={line} className={s.headingLine}>
                    {i > 0 && ' '}
                    {line}
                  </span>
                ))}
              </h2>
              <p className={s.body}>{act2.line}</p>
              <CalmButton
                href={`#gmc-${act2.landmarks[0]?.id ?? ''}`}
                label={act2.cta}
                variant="outline"
                className={`${s.openCta} ${s.inkButton}`}
                onClick={(e) => {
                  e.preventDefault()
                  go(0)
                }}
              />
            </div>
          </div>
        )}

        {/* Still part of the opening, so the nav keeps the tone it has over the statement. */}
        <div
          className={s.photo}
          data-tone={SHOW_PANEL ? 'light' : 'dark'}
          data-full={!SHOW_PANEL || undefined}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img fetchPriority="low" src={SHOW_PANEL ? act2.background : act2.full.src} alt={SHOW_PANEL ? '' : act2.full.alt} />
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
              <img fetchPriority="low" src={act2.window.src} alt={act2.window.alt} />
            </div>
            {SHOW_PANEL ? (
              <p className={s.title}>
                <span className={s.titleScript}>{act2.card.script}</span> {act2.card.title}
              </p>
            ) : (
              // the section's title, on the card: "Thread by thread," in the script, "a city rises" in capitals
              <h2 id="calm-act2-title" className={s.title}>
                <span className={s.titleScript}>{act2.heading[0]}</span>{' '}
                <span>{act2.heading.slice(1).join(' ')}</span>
              </h2>
            )}
            {/* its foot line ("gmc.bt · as of ...") is a source line: gone with the others (user, 21 Dec 2026) */}
          </div>
        </div>
      </div>

      {!SHOW_STRIP && <CalmProjects source={RIVER_SOURCE} />}

      {/* The slider: the progress bar along the top, and the strip that moves sideways under it. */}
      {SHOW_STRIP && (
        <div ref={story} className={s.story}>
          <div className={s.sticky}>
            <nav ref={prog} className={s.prog} data-tone="light" aria-label="Landmarks">
              <div className={s.rail}>
                <span className={s.railBase} aria-hidden />
                <span className={s.railFill} data-fill aria-hidden />
                <ol className={s.railStops}>
                  {act2.landmarks.map((l, i) => (
                    <li
                      key={l.id}
                      className={s.railStop}
                      style={{ left: `${(i / Math.max(1, count - 1)) * 100}%` }}
                      data-edge={i === 0 ? 'first' : i === count - 1 ? 'last' : undefined}
                    >
                      <span className={s.railMark} data-mark aria-hidden />
                      <button type="button" className={s.railName} data-name onClick={() => go(i)}>
                        {l.num}
                        <span className={s.railNameText}>&nbsp; {l.name}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </nav>
            <div ref={track} className={s.track}>
              {/* Each landmark's two panels (its card with today's pictures, and the vision), as they were. */}
              {act2.landmarks.map((l, i) => (
                <div key={l.id} className={s.group} data-group={i}>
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
                          {l.num}
                          {l.status && ` · ${l.status}`}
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
                            {/* Under the picture: only its start date and its progress (user, 17 Dec 2026). */}
                            <span className={s.cap}>
                              <span>{c.date ?? SAMPLE_DATES[k % SAMPLE_DATES.length]}</span>
                              <span className={s.pct}>{c.pct ?? SAMPLE_PCT[k % SAMPLE_PCT.length]}</span>
                            </span>
                          </li>
                        ))}
                      </ol>
                      <div className={s.cardFoot}>
                        <CalmButton
                          href={act2.end.link.href}
                          label="View the project"
                          variant="outline"
                          className={s.inkButton}
                        />
                      </div>
                    </div>
                  </article>

                  {/* The vision, as in the feedback's demo (user, 17 Dec 2026): on maroon with the topo pattern, the number,
    the render inside the stepped cross, then the name and its line as one centred group. */}
                  <figure className={s.vision} data-tone="dark">
                    <p className={s.vNum}>
                      {l.num} <i aria-hidden /> {String(act2.landmarks.length).padStart(2, '0')}
                    </p>
                    <span className={s.vCross}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className={s.render} src={l.render.src} alt={l.render.alt} loading="lazy" />
                    </span>
                    <figcaption className={s.vText}>
                      <span className={s.vName}>{l.name}</span>
                      {LINES[l.id] && <span className={s.vLine}>{LINES[l.id]}</span>}
                      <span className={s.credit}>{l.render.credit || 'The vision · render'}</span>
                    </figcaption>
                  </figure>
                </div>
              ))}

              {/* The close: a calm picture inset from the screen's edges, and over it, centred in white, the dragon,
              the draft's own words and the way to the full dossier. */}
              <div className={s.end} data-tone="light">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className={s.endImage}
                  src={act2.end.image.src}
                  alt={act2.end.image.alt}
                  loading="lazy"
                />
                <p className={s.endCredit}>{act2.end.image.credit}</p>
                <div className={s.endSide}>
                  <span className={s.endMark} aria-hidden />
                  <p className={s.endText}>{act2.end.text}</p>
                  <CalmButton href={act2.end.link.href} label={act2.end.link.label} tone="dark" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
