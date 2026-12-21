'use client'

import { useLenis } from 'lenis/react'
import { useEffect, useRef } from 'react'

import { calm } from '@/content/home'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'

import { CalmButton } from './CalmButton'
import s from './CalmProjects.module.css'
import { cls } from './cls'
import { glide, SEED } from './glide'
import { FROM_LETTER, FROM_SMALL, letters, RISE, SMALL } from './heroEntrance'
import { startInkRiver } from './inkRiver'
import { LINES, SAMPLE_DATES } from './projects'
import { holdTopo } from './topoGround'

/**
 * The five projects of "GMC City now" as a timeline down a river (user, 20 Dec 2026, after two references: a line down
 * the middle with pictures and words taking turns at its sides, and a winding dotted path for the tabs).
 *   The river: a thin one down the middle, painted by the second section's brush (inkRiver.js) as you scroll, with
 *     light running down it all the time so it flows.
 *   Each project, title first: its name on the left and its one line across the river, level with its dot. Under them
 *     the comparison, both halves the same size: how it is today on the left (two to four pictures), the concept on
 *     the right. (The same day, second pass: before that each picture had its words across the river.)
 *   The tabs: a small winding river at the left of the screen with a stop for each project; the way behind you is
 *     drawn solid, the way ahead dotted, the current one is filled with a ring around it. Hidden for now.
 * Phones: the same in one column, the river a pale background winding behind it, no dots or tabs.
 */

/** The winding tabs at the left of the screen: hidden 20 Dec 2026 at the user's request; true brings them back. */
const SHOW_TABS: boolean = false

/** The tabs' river (after the user's image): its stops, and the bends from each to the next. */
const STOPS: [number, number][] = [
  [52, 16],
  [26, 118],
  [60, 222],
  [34, 322],
  [50, 426],
]
const BENDS = [
  'M52 16C34 26 30 42 36 58S42 86 26 118',
  'M26 118C18 150 26 162 42 158S62 168 57 188S62 208 60 222',
  'M60 222C62 248 48 252 38 260S28 290 34 322',
  'M34 322C30 350 52 346 56 366S44 396 50 426',
]

/** Where a project sits best on the screen: in the middle, or just under the nav when it is taller. */
export function projectTop(el: HTMLElement) {
  const r = el.getBoundingClientRect()
  const nav = document.querySelector<HTMLElement>('header[data-bar]')?.offsetHeight ?? 80
  return r.top + window.scrollY - Math.max(nav + 4, (window.innerHeight - r.height) / 2)
}

/** Where the river comes in from the picture above: `at`, the part of the picture's width where its river leaves the
 *  bottom edge, the picture's width over its height, and `gap`, how far in from the screen's sides and the section's
 *  foot the picture sits (it covers one screen, at least 560px tall, less the gap all round). */
type Source = { at: number; aspect: number; gap: number }

/**
 * The river's last stretch, down to the masterplan's burgundy card (user, 21 Dec 2026). It lives in the masterplan's
 * held screen, under the card, so it stays with the card while that grows; what it shows is the foot of the projects'
 * own river, copied over as it is painted, so the water runs on through the join without a seam.
 */
export function RiverEnd({ className }: { className?: string }) {
  return (
    <div className={`${s.end} ${className ?? ''}`} data-river-end aria-hidden>
      <canvas />
      <svg className={s.flow}>
        <path />
        <path />
      </svg>
    </div>
  )
}

export function CalmProjects({ source }: { source?: Source } = {}) {
  const root = useRef<HTMLDivElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)
  const river = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const flow = useRef<SVGSVGElement>(null)
  const tabs = useRef<HTMLElement>(null)
  // each project's words follow the river: called with how far its tip is past the project's dot, in px
  const follow = useRef<((past: number) => void)[]>([])
  const lenis = useLenis()
  const { landmarks } = calm.act2

  const go = (i: number) => {
    const el = root.current?.querySelectorAll<HTMLElement>('[data-project]')[i]
    if (!el) return
    if (lenis) lenis.scrollTo(projectTop(el), { duration: 1.6 })
    else window.scrollTo({ top: projectTop(el), behavior: 'auto' })
  }

  // The faint topo map behind it, as in the other calm sections.
  useEffect(() => holdTopo(topo.current), [])

  // The river, through the middle of every dot, swinging to one side and the other between them.
  useEffect(() => {
    const track = root.current
    const sec = river.current
    const cv = canvas.current
    const svg = flow.current
    if (!track || !sec || !cv || !svg) return
    // Phones: no dots; the river is a background that passes between the projects and swings wide behind them.
    const phone = !window.matchMedia('(min-width: 901px)').matches
    // Each project's dot shows once the river has reached it (CSS: hidden until then, only where the river runs).
    const dots = Array.from(track.querySelectorAll<HTMLElement>('[data-dot]'))
    let dotYs: number[] = []
    // The river's box reaches on under the next section by the height of its last stretch there (RiverEnd).
    const end = document.querySelector<HTMLElement>('[data-river-end]')
    const endCanvas = end?.querySelector('canvas')
    const endFlow = end?.querySelector('svg')
    const run = () => end?.offsetHeight ?? 0
    const reachOn = () => sec.style.setProperty('--run', `${run()}px`)
    reachOn()
    const seen = new ResizeObserver(reachOn)
    if (end) seen.observe(end)
    track.dataset.inked = 'true'
    const stop = startInkRiver({
      track,
      sec,
      cv,
      // a thin river (user, 21 Dec 2026; it was 25)
      width: 15,
      // phones: a pale background, so it is painted at a lower resolution (well under half the pixels to fill on
      // every scroll step, which is what keeps the scroll smooth there)
      maxDpr: phone ? 1.25 : undefined,
      course: (w, h) => {
        const top = sec.getBoundingClientRect().top
        // phones: it keeps to the right of the middle, clear of where most of the words (set from the left) are
        const mid = phone ? w * 0.66 : w / 2
        // the river's own band down the middle (the CSS --mid), which its bends keep to
        const band = phone ? w * 1.25 : source ? Math.min(168, Math.max(112, window.innerWidth * 0.09)) : w
        const dots = phone
          ? Array.from(track.querySelectorAll('[data-project]')).map((d) => d.getBoundingClientRect().top - 44 - top)
          : Array.from(track.querySelectorAll('[data-dot]')).map((d) => {
              const r = d.getBoundingClientRect()
              return r.top + r.height / 2 - top
            })
        const ys = [-30, ...dots, h + 10]
        const points: [number, number][] = [[mid, ys[0]!]]
        let from = 1
        if (source) {
          // From the picture (the river's box reaches a little up behind it, CSS): it starts at the bottom edge where
          // the picture's river leaves it (the picture covers
          // its box, so it is scaled and cut to it), runs on down, bends over to the middle well above the first
          // project's words and comes down into its dot.
          const g = source.gap
          const W = track.clientWidth - g * 2
          const H = Math.max(window.innerHeight, 560) - g * 2
          const shown = Math.max(W, H * source.aspect)
          // which part of a picture wider than its box is shown: its own object-position (CalmAct2.module.css)
          const picture = track.previousElementSibling?.querySelector('img')
          const part = picture ? parseFloat(getComputedStyle(picture).objectPosition) / 100 : 0.5
          const x = g + (W - shown) * part + source.at * shown
          const b = ys[1]!
          const d = x - mid
          points.splice(
            0,
            1,
            [x, -2],
            [x - d * 0.04, b * 0.2],
            [mid + d * 0.45, b * 0.42],
            [mid + d * 0.08, b * 0.66],
            [mid, b * 0.84],
            [mid, b],
          )
          from = 2
        }
        for (let i = from; i < ys.length; i++) {
          const a = ys[i - 1]!
          const b = ys[i]!
          const swing = band * 0.17 * (i % 2 ? 1 : -1)
          points.push([mid + swing, a + (b - a) * 0.34], [mid - swing * 0.8, a + (b - a) * 0.7], [mid, b])
        }
        // it leaves through the middle of the foot, where the masterplan's card takes it up
        points[points.length - 1]![0] = w / 2
        return points
      },
      // the brush keeps to a line two thirds down the screen. From a picture it sets off sooner: the water runs out of
      // the picture's river as soon as the picture's foot comes up into view, and meets that line on the way.
      progress: () => {
        const r = sec.getBoundingClientRect()
        const vh = window.innerHeight
        const down = vh * 0.68 - r.top
        return (source ? Math.max(down, (vh - r.top) * 0.543) : down) / r.height
      },
      onBuild: (points) => {
        const d = `M${points
          .filter((_, i) => i % 6 === 0)
          .map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`)
          .join('L')}`
        svg.querySelectorAll('path').forEach((p) => p.setAttribute('d', d))
        endFlow?.querySelectorAll('path').forEach((p) => {
          p.setAttribute('d', d)
          p.setAttribute('transform', `translate(0 ${run() - sec.clientHeight})`)
        })
        if (endCanvas) {
          endCanvas.width = cv.width
          endCanvas.height = Math.round((run() * cv.height) / sec.clientHeight)
        }
        const top = sec.getBoundingClientRect().top
        dotYs = dots.map((dot) => {
          const r = dot.getBoundingClientRect()
          return r.top + r.height / 2 - top
        })
      },
      onPaint: (p, [, y]) => {
        // the light on the water, up to the brush and no further than this section
        const own = sec.clientHeight - run()
        const lit = p >= 1 ? own : Math.min(own, Math.max(0, y - 14))
        svg.style.clipPath = `inset(0 0 calc(100% - ${lit.toFixed(0)}px) 0)`
        if (endCanvas && endFlow && endCanvas.height) {
          const c = endCanvas.getContext('2d')
          c?.clearRect(0, 0, endCanvas.width, endCanvas.height)
          c?.drawImage(cv, 0, endCanvas.height - cv.height)
          // moved, not copied: shown twice, the join would be darker
          cv.getContext('2d')?.clearRect(0, cv.height - endCanvas.height, cv.width, endCanvas.height)
          const shown = Math.max(0, y - 14 - own)
          endFlow.style.clipPath = p >= 1 ? 'none' : `inset(0 0 calc(100% - ${shown.toFixed(0)}px) 0)`
        }
        dots.forEach((dot, i) => {
          const past = p >= 1 ? Infinity : y - (dotYs[i] ?? 0)
          dot.toggleAttribute('data-reached', past >= -4)
          follow.current[i]?.(past)
        })
      },
    })
    return () => {
      stop()
      seen.disconnect()
      delete track.dataset.inked
    }
  }, [source])

  // The tabs: which project is on screen.
  useGSAP(
    () => {
      const q = gsap.utils.selector(root)
      const projects = q('[data-project]') as HTMLElement[]
      const nav = tabs.current
      if (!nav || !projects.length) return
      const stops = Array.from(nav.querySelectorAll<HTMLElement>('[data-stop]'))
      const bends = Array.from(nav.querySelectorAll<SVGPathElement>('[data-bend]'))

      // The tabs: the current project is the last to have come up past the middle of the screen; the way to the next
      // one fills as it comes.
      let current = -1
      const mark = () => {
        const line = window.innerHeight * 0.55
        const tops = projects.map((p) => p.getBoundingClientRect().top)
        let now = 0
        tops.forEach((t, i) => {
          if (t <= line) now = i
        })
        bends.forEach((b, i) => {
          const part = (line - tops[i]!) / (tops[i + 1]! - tops[i]!)
          b.style.strokeDashoffset = String(1 - Math.min(1, Math.max(0, part)))
        })
        if (now === current) return
        current = now
        stops.forEach((el, i) => {
          el.dataset.state = i === now ? 'current' : i < now ? 'passed' : 'ahead'
          if (i === now) el.setAttribute('aria-current', 'step')
          else el.removeAttribute('aria-current')
        })
      }
      mark()
      gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: 'top bottom',
          end: 'bottom top',
          onUpdate: mark,
          onRefresh: mark,
        },
      })
    },
    { scope: root },
  )

  // Coming in as the hero does (user, 21 Dec 2026): the name and its line letter by letter, each rising out of its
  // word. On desktop they are tied to the river (same day: "follow the scrolling river"): the letters rise as its tip
  // comes down to the project's dot and go back as it draws back; the small labels and the button come in on their own
  // once the dot is reached. Without the river it all plays by itself as the project scrolls in.
  // The pictures grow into place with the scroll (same day, after a recording): today's as one group and the concept
  // each start at an eighth of their size in a top corner of their own place and grow out of it as they come up the
  // screen: from the right corner in the first project, the left in the second, and so on in turn.
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const q = gsap.utils.selector(root)
      const byRiver = window.matchMedia('(min-width: 901px)').matches
      const seen: MutationObserver[] = []
      const stops: (() => void)[] = []
      ;(q('[data-project]') as HTMLElement[]).forEach((project, i) => {
        const find = (sel: string) => project.querySelectorAll(sel)
        const dot = project.querySelector('[data-dot]')
        const name = letters(find(cls(s.name))[0])
        const line = letters(find(cls(s.line))[0])
        const today = find(cls(s.shots))[0] as HTMLElement
        const pictures = [today, ...(find(cls(s.render)) as unknown as HTMLElement[])]
        // side by side they grow as one, on today's place; stacked (phones) each grows as it comes up itself
        ;(byRiver ? [pictures] : pictures.map((p) => [p])).forEach((group) => {
          const grow = gsap.fromTo(
            group,
            { scale: SEED, transformOrigin: i % 2 ? '0% 0%' : '100% 0%' },
            { scale: 1, ease: 'sine.inOut', duration: 1, paused: true },
          )
          // (phones: a shorter glide, so a picture is there as soon as the finger has brought it up)
          const growth = glide((p) => grow.progress(p), byRiver ? undefined : 0.18)
          const read = (self: ScrollTrigger) => growth.to(self.progress)
          ScrollTrigger.create({
            trigger: group[0],
            // the group itself changes size, but not where its top is
            start: 'top 92%',
            end: byRiver ? 'top 42%' : 'top 58%',
            refreshPriority: -1,
            onUpdate: read,
            onRefresh: read,
          })
          stops.push(growth.stop)
        })
        const small = (tl: gsap.core.Timeline, button: number) =>
          tl
            .fromTo(find(cls(s.label)), FROM_SMALL, SMALL, 0.15)
            .fromTo(find(cls(s.button)), FROM_SMALL, SMALL, button)

        if (!byRiver || !dot) {
          const tl = gsap.timeline({
            scrollTrigger: { trigger: project, start: 'top 72%', toggleActions: 'play none none reverse' },
          })
          small(tl, 1.15)
            .fromTo(find(cls(s.num)), FROM_SMALL, SMALL, 0)
            .fromTo(name, FROM_LETTER, RISE, 0)
            .fromTo(line, FROM_LETTER, RISE, 0.25)
          if (dot) tl.fromTo(dot, { scale: 0 }, { scale: 1, duration: 0.7, ease: 'power3.out' }, 0)
          return
        }

        // with the river: moved along by where its tip is
        const words = gsap
          .timeline({ paused: true })
          .fromTo(find(cls(s.num)), FROM_SMALL, SMALL, 0)
          .fromTo(
            name,
            FROM_LETTER,
            { yPercent: 0, ease: 'power2.out', duration: 1, stagger: { amount: 1 } },
            0,
          )
          .fromTo(
            line,
            FROM_LETTER,
            { yPercent: 0, ease: 'power2.out', duration: 1, stagger: { amount: 1 } },
            0.35,
          )
        const clamp = gsap.utils.clamp(0, 1)
        // from 150px above the dot to just past it
        follow.current[i] = (past) => words.progress(clamp((past + 150) / 200))

        const labels = small(gsap.timeline({ paused: true }), 0.5)
        const sync = () =>
          dot.hasAttribute('data-reached') ? labels.timeScale(1).play() : labels.timeScale(2).reverse()
        sync()
        const watch = new MutationObserver(sync)
        watch.observe(dot, { attributes: true, attributeFilter: ['data-reached'] })
        seen.push(watch)
      })
      return () => {
        follow.current = []
        seen.forEach((w) => w.disconnect())
        stops.forEach((stop) => stop())
      }
    },
    { scope: root },
  )

  return (
    <div ref={root} className={s.projects} data-tabs={SHOW_TABS || undefined}>
      <div className={s.ground} aria-hidden>
        <canvas ref={topo} />
      </div>
      {SHOW_TABS && (
        <div className={s.hold}>
          <nav ref={tabs} className={s.tabs} aria-label="Projects">
            <svg viewBox="0 0 84 442" aria-hidden>
              {BENDS.map((d) => (
                <path key={d} className={s.ahead} d={d} />
              ))}
              {BENDS.map((d) => (
                <path key={d} className={s.behind} d={d} pathLength={1} data-bend />
              ))}
            </svg>
            {landmarks.map((l, i) => {
              const [x, y] = STOPS[i] ?? [42, 0]
              return (
                <button
                  key={l.id}
                  type="button"
                  className={s.stop}
                  style={{ left: `${(x / 84) * 100}%`, top: `${(y / 442) * 100}%` }}
                  data-stop
                  data-state={i === 0 ? 'current' : 'ahead'}
                  onClick={() => go(i)}
                >
                  <span className={s.stopName}>{l.name}</span>
                </button>
              )
            })}
          </nav>
        </div>
      )}

      <div ref={river} className={s.river} data-wide={source ? true : undefined} aria-hidden>
        <canvas ref={canvas} />
        <svg ref={flow} className={s.flow}>
          <path />
          <path />
        </svg>
      </div>

      <ol className={s.list}>
        {landmarks.map((l) => {
          const k = l.today.length - 1
          const latest = l.today[k]
          return (
            <li
              key={l.id}
              id={`gmc-${l.id}`}
              className={s.project}
              data-project
              aria-labelledby={`gmc-${l.id}-name`}
            >
              <header className={s.head}>
                <div className={s.title}>
                  <p className={s.num}>{l.num}</p>
                  <h3 id={`gmc-${l.id}-name`} className={s.name}>
                    {l.name}
                  </h3>
                </div>
                <span className={s.dot} data-dot aria-hidden />
                <p className={s.line}>{LINES[l.id]}</p>
              </header>

              <div className={s.compare} data-tall={l.yesterday ? true : undefined}>
                <section className={s.half}>
                  <div className={s.label}>
                    <h4 className={s.kind}>{l.yesterday ? 'Now' : 'Today'}</h4>
                    {/* a percentage only where the draft gives one */}
                    <p className={s.when}>
                      {latest?.pct && `${latest.pct} complete · `}
                      {latest?.date ?? SAMPLE_DATES[k % SAMPLE_DATES.length]}
                    </p>
                  </div>
                  <ul className={s.shots} data-count={l.today.length}>
                    {l.today.map((shot, n) => (
                      <li key={shot.src}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={shot.src}
                          alt={shot.alt ?? `${l.name} today, picture ${n + 1}`}
                          style={{ objectPosition: shot.at }}
                          loading="lazy"
                        />
                      </li>
                    ))}
                  </ul>
                </section>

                <section className={s.half}>
                  <div className={s.label}>
                    <h4 className={s.kind}>{l.yesterday ? 'Yesterday' : 'The concept'}</h4>
                    {!l.yesterday && <p className={s.when}>Render</p>}
                  </div>
                  <div className={s.render}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={(l.yesterday ?? l.render).src}
                      alt={(l.yesterday ?? l.render).alt}
                      style={l.yesterday ? { objectPosition: l.yesterday.at } : { scale: l.render.zoom }}
                      loading="lazy"
                    />
                  </div>
                  <CalmButton
                    href={calm.act2.end.link.href}
                    label="View the project"
                    variant="outline"
                    className={s.button}
                  />
                </section>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
