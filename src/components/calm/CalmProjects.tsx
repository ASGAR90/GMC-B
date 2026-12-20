'use client'

import { useLenis } from 'lenis/react'
import { useEffect, useRef } from 'react'

import { calm } from '@/content/home'
import { gsap, useGSAP } from '@/lib/gsap'

import { CalmButton } from './CalmButton'
import s from './CalmProjects.module.css'
import { cls } from './cls'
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
 * Phones: the same in one column, without the river and the tabs, for now.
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
  return r.top + window.scrollY - Math.max(84, (window.innerHeight - r.height) / 2)
}

export function CalmProjects() {
  const root = useRef<HTMLDivElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)
  const river = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const flow = useRef<SVGSVGElement>(null)
  const tabs = useRef<HTMLElement>(null)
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
    if (!track || !sec || !cv || !svg || !window.matchMedia('(min-width: 901px)').matches) return
    return startInkRiver({
      track,
      sec,
      cv,
      width: 25,
      course: (w, h) => {
        const top = sec.getBoundingClientRect().top
        const mid = w / 2
        const dots = Array.from(track.querySelectorAll('[data-dot]')).map((d) => {
          const r = d.getBoundingClientRect()
          return r.top + r.height / 2 - top
        })
        const ys = [-30, ...dots, h + 10]
        const points: [number, number][] = [[mid, ys[0]!]]
        for (let i = 1; i < ys.length; i++) {
          const a = ys[i - 1]!
          const b = ys[i]!
          const swing = w * 0.17 * (i % 2 ? 1 : -1)
          points.push([mid + swing, a + (b - a) * 0.34], [mid - swing * 0.8, a + (b - a) * 0.7], [mid, b])
        }
        return points
      },
      // the brush keeps to a line two thirds down the screen
      progress: () => {
        const r = sec.getBoundingClientRect()
        return (window.innerHeight * 0.68 - r.top) / r.height
      },
      onBuild: (points) => {
        const d = `M${points
          .filter((_, i) => i % 6 === 0)
          .map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`)
          .join('L')}`
        svg.querySelectorAll('path').forEach((p) => p.setAttribute('d', d))
      },
      onPaint: (p, [, y]) => {
        svg.style.clipPath = p >= 1 ? 'none' : `inset(0 0 calc(100% - ${Math.max(0, y - 14).toFixed(0)}px) 0)`
      },
    })
  }, [])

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

  // Coming in: the name and its line rise a little and fade in with the dot; then the pictures only fade, today's one
  // after another and the concept last.
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const q = gsap.utils.selector(root)
      ;(q('[data-project]') as HTMLElement[]).forEach((project) => {
        const find = (sel: string) => project.querySelectorAll(sel)
        gsap
          .timeline({
            scrollTrigger: { trigger: project, start: 'top 72%', toggleActions: 'play none none reverse' },
          })
          .fromTo(find('[data-dot]'), { scale: 0 }, { scale: 1, duration: 0.7, ease: 'power3.out' }, 0)
          .fromTo(
            find(`${cls(s.title)}, ${cls(s.line)}`),
            { y: 22, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 1, ease: 'power2.out', stagger: 0.12 },
            0.1,
          )
        gsap
          .timeline({
            scrollTrigger: {
              trigger: find(cls(s.compare))[0],
              start: 'top 76%',
              toggleActions: 'play none none reverse',
            },
          })
          .fromTo(
            find(`${cls(s.label)}, ${cls(s.shots)} > li, ${cls(s.render)}, ${cls(s.button)}`),
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 1.1, ease: 'power2.out', stagger: 0.1 },
            0,
          )
      })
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

      <div ref={river} className={s.river} aria-hidden>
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

              <div className={s.compare}>
                <section className={s.half}>
                  <div className={s.label}>
                    <h4 className={s.kind}>Today</h4>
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
                        <img src={shot.src} alt={`${l.name} today, picture ${n + 1}`} loading="lazy" />
                      </li>
                    ))}
                  </ul>
                </section>

                <section className={s.half}>
                  <div className={s.label}>
                    <h4 className={s.kind}>The concept</h4>
                    <p className={s.when}>Render</p>
                  </div>
                  <div className={s.render}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={l.render.src} alt={l.render.alt} loading="lazy" />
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
