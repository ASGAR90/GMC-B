'use client'

/*
 * The investment detail page (/invest), GMC-B overlay (user, 17 Dec 2026): the reference page's content
 * (src/content/investPage.ts) in the calm version's design system. Every level of type comes from
 * calm/type.module.css; colours, tiles, cards, the oval link, hairline lists and the footer are the calm page's own:
 *   white ground with the faint contour map · figures on light and tan square tiles (CalmInvest) · sector cards on
 *   the soft white with a ridge-topped photo (CalmInvest) · hairline numbered lists (the FAQ) · the calm footer.
 * Square corners throughout. Motion: each block rises in once as it arrives (none with reduced motion).
 */
import { useLenis } from 'lenis/react'
import type { MouseEvent } from 'react'
import { useEffect, useRef, useState } from 'react'

import { CalmFooter } from '@/components/calm/CalmClosing'
import closing from '@/components/calm/CalmClosing.module.css'
import { investPage as p } from '@/content/investPage'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'

import { drawTopo } from '../intro/topo'
import s from './InvestPage.module.css'

const pad = (n: number) => String(n).padStart(2, '0')

/** The Acts' categories, in the reference's order of first appearance, and their years (from each Act's number). */
const CATEGORIES = [...new Set(p.legislation.acts.map((a) => a.category))]
const yearOf = (no: string) => no.match(/20\d\d/g)?.at(-1) ?? ''
const YEARS = [...new Set(p.legislation.acts.map((a) => yearOf(a.no)))].sort()
/** The seven licensing steps fall into four phases (our grouping of the reference's steps). */
const PHASES = [
  { name: 'Engage', steps: 2 },
  { name: 'Apply & review', steps: 2 },
  { name: 'Approval', steps: 2 },
  { name: 'Licence', steps: 1 },
]
const phaseOf = (i: number) => {
  let n = i
  for (const ph of PHASES) {
    if (n < ph.steps) return ph.name
    n -= ph.steps
  }
  return ''
}
const [lead, ...rest] = p.news.items as [(typeof p.news.items)[number], ...typeof p.news.items]

export function InvestPage() {
  const root = useRef<HTMLDivElement>(null)
  const lenis = useLenis()
  const [category, setCategory] = useState('All')
  const [step, setStep] = useState(0)
  const current = p.licensing.steps[step]!
  // the filter changes the page's height: re-measure the rise-in points below it
  useEffect(() => ScrollTrigger.refresh(), [category])

  useGSAP(
    () => {
      const el = root.current!
      // the faint contour map: the page's ground, and each figure tile's motif (light lines on tan)
      const draw = () => {
        el.querySelectorAll<HTMLCanvasElement>('canvas[data-topo]').forEach((c) =>
          drawTopo(c, c.clientWidth, c.clientHeight, c.dataset.topo || undefined),
        )
      }
      draw()
      addEventListener('resize', draw)

      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // the four figures count up from zero as the page opens (user, 17 Dec 2026)
        el.querySelectorAll<HTMLElement>('[data-count]').forEach((n, i) => {
          const end = Number(n.dataset.count!.replace(/,/g, ''))
          const fmt = new Intl.NumberFormat('en-US')
          const v = { x: 0 }
          n.textContent = '0'
          gsap.to(v, {
            x: end,
            duration: 2.2,
            delay: 0.5 + i * 0.12,
            ease: 'power3.out',
            onUpdate: () => {
              n.textContent = fmt.format(Math.round(v.x))
            },
          })
        })
        gsap.set('[data-rise]', { y: 32, autoAlpha: 0 })
        ScrollTrigger.batch('[data-rise]', {
          start: 'top 88%',
          once: true,
          onEnter: (els) =>
            gsap.to(els, { y: 0, autoAlpha: 1, duration: 1.1, ease: 'power2.out', stagger: 0.08, overwrite: true }),
        })
      }
      return () => removeEventListener('resize', draw)
    },
    { scope: root },
  )

  // The tabs jump to their part of the page, clear of the top nav (80px).
  const jump = (e: MouseEvent<HTMLAnchorElement>) => {
    const id = e.currentTarget.getAttribute('href')
    if (!id?.startsWith('#') || !lenis) return
    e.preventDefault()
    lenis.scrollTo(id, { offset: -100, duration: 1.4 })
  }

  return (
    <div ref={root} className={s.page}>
      <canvas data-topo="" className={s.ground} aria-hidden />

      <main className={s.main}>
        {/* ── Title ── */}
        <header id="why" className={s.hero}>
          <a href="/" className={s.back} data-rise>
            <svg viewBox="0 0 24 12" fill="none" aria-hidden>
              <path d="M24 6H2M7 1L2 6l5 5" />
            </svg>
            Back to home
          </a>
          <p className={s.kicker} data-rise>
            {p.kicker}
          </p>
          <h1 className={s.h1} data-rise>
            {p.title}
          </h1>
          <p className={s.lead} data-rise>
            {p.lead}
          </p>
          <ul className={s.tabs} data-rise>
            {p.tabs.map((t, i) => (
              <li key={t.href}>
                <a className={s.tab} href={t.href} onClick={jump} aria-current={i === 0 ? 'true' : undefined}>
                  {t.label}
                </a>
              </li>
            ))}
          </ul>
        </header>

        {/* ── The figures: four square tiles, light and tan ── */}
        <ul className={s.figures} aria-label="GMC in figures">
          {p.figures.map((f, i) => {
            const tone = i % 2 ? 'tan' : 'light'
            return (
              <li key={f.label} className={s.tile} data-tone={tone} data-rise>
                <canvas data-topo={tone === 'tan' ? '251, 246, 238' : ''} className={s.motif} aria-hidden />
                <div className={s.figure}>
                  <p className={s.value}>
                    <span data-count={f.value}>{f.value}</span>
                    {f.unit && <span className={s.unit}>{f.unit}</span>}
                  </p>
                  <p className={s.figureLabel}>{f.label}</p>
                </div>
              </li>
            )
          })}
        </ul>

        {/* ── The eight sectors ── */}
        <section id="sectors" className={s.section} aria-labelledby="invest-sectors">
          <div className={s.centreHead} data-rise>
            <p className={s.script}>{p.sectors.script}</p>
            <h2 id="invest-sectors" className={s.h2}>
              {p.sectors.title}
            </h2>
          </div>
          <ul className={s.cards}>
            {p.sectors.items.map((it, i) => (
              <li key={it.name} className={s.card} data-rise>
                <div className={s.cardWords}>
                  <p className={s.cardMeta}>
                    <span className={s.cardMarks} aria-hidden>
                      <i />
                      <i />
                    </span>
                    {pad(i + 1)} / {pad(p.sectors.items.length)}
                  </p>
                  <h3 className={s.cardTitle}>{it.name}</h3>
                  <span className={s.cardRule} aria-hidden />
                </div>
                <div className={s.cardImage}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.image} alt="" loading="lazy" />
                </div>
                <div className={s.cardBody}>
                  <p className={s.cardFigure}>
                    {it.value} <span className={s.cardUnit}>{it.unit}</span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Investor support and the Bitcoin Pledge: a light card and a tan one ── */}
        <section id="support" className={s.pair} aria-label="Investor support">
          <article className={s.panel} data-tone="light" data-rise>
            <p className={s.kicker}>{p.support.kicker}</p>
            <h2 className={s.h2Small}>{p.support.title}</h2>
            <p className={s.body}>{p.support.body}</p>
            <div className={s.actions}>
              <a className={s.button} href={p.support.primary.href}>
                {p.support.primary.label}
              </a>
              <a className={s.textLink} href={p.support.secondary.href} target="_blank" rel="noreferrer">
                {p.support.secondary.label} <span aria-hidden>↗</span>
              </a>
            </div>
          </article>
          <article className={s.panel} data-tone="tan" data-rise>
            <canvas data-topo="251, 246, 238" className={s.motif} aria-hidden />
            <p className={s.kicker}>{p.pledge.kicker}</p>
            <h2 className={s.h2Small}>{p.pledge.title}</h2>
            <p className={s.body}>
              {p.pledge.body.map((part, i) =>
                typeof part === 'string' ? (
                  part
                ) : 'link' in part ? (
                  <a key={i} href={part.href} target="_blank" rel="noreferrer">
                    {part.link}
                  </a>
                ) : (
                  <strong key={i}>{part.strong}</strong>
                ),
              )}
            </p>
          </article>
        </section>

        {/* ── Licensing: the seven steps as a track grouped in four phases; the chosen step opens below it
            (hover, click or arrow keys), with the time a step takes where the reference gives it ── */}
        <section id="licensing" className={s.licence} aria-labelledby="invest-licensing">
          <div className={s.licenceHead} data-rise>
            <div className={s.licenceTitle}>
              <p className={s.kicker}>{p.licensing.kicker}</p>
              <h2 id="invest-licensing" className={s.h2Small}>
                {p.licensing.title}
              </h2>
            </div>
            <a className={s.button} href={p.licensing.portal.href} target="_blank" rel="noreferrer">
              {p.licensing.portal.label} <span aria-hidden>↗</span>
            </a>
          </div>

          <div className={s.track} data-rise>
            <div className={s.phases} aria-hidden>
              {PHASES.map((ph) => (
                <span key={ph.name} className={s.phase} style={{ gridColumn: `span ${ph.steps}` }}>
                  {ph.name}
                </span>
              ))}
            </div>
            <ol className={s.nodes} role="tablist" aria-label="The seven licensing steps">
              {p.licensing.steps.map((st, i) => (
                <li key={st.title} className={s.node} data-done={i < step || undefined} role="presentation">
                  <button
                    type="button"
                    role="tab"
                    id={`licence-tab-${i}`}
                    aria-selected={i === step}
                    aria-controls="licence-step"
                    tabIndex={i === step ? 0 : -1}
                    onClick={() => setStep(i)}
                    onMouseEnter={() => setStep(i)}
                    onKeyDown={(e) => {
                      const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1
                      if (to < 0 || to >= p.licensing.steps.length) return
                      e.preventDefault()
                      setStep(to)
                      document.getElementById(`licence-tab-${to}`)?.focus()
                    }}
                  >
                    <span className={s.dot}>{i + 1}</span>
                    <span className={s.nodeTitle}>{st.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <div id="licence-step" role="tabpanel" aria-labelledby={`licence-tab-${step}`} className={s.stepPanel}>
            <p className={s.stepBig} aria-hidden>
              {pad(step + 1)}
            </p>
            <div key={step} className={s.stepWords}>
              <p className={s.kicker}>
                Step {pad(step + 1)} of {pad(p.licensing.steps.length)} · {phaseOf(step)}
              </p>
              <h3 className={s.stepTitle}>{current.title}</h3>
              <p className={s.stepText}>{current.text}</p>
            </div>
            <div className={s.stepNav}>
              <button type="button" onClick={() => setStep(step - 1)} disabled={step === 0} aria-label="Previous step">
                <svg viewBox="0 0 24 12" fill="none" aria-hidden>
                  <path d="M24 6H2M7 1L2 6l5 5" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                disabled={step === p.licensing.steps.length - 1}
                aria-label="Next step"
              >
                <svg viewBox="0 0 24 12" fill="none" aria-hidden>
                  <path d="M0 6h22M17 1l5 5-5 5" />
                </svg>
              </button>
            </div>
          </div>
        </section>

        {/* ── Legislation, full bleed on the calm maroon: the head held on the left with the count as a big figure;
            on the right a filter by category and the Acts by year, each row a link to its official PDF ── */}
        <section id="legislation" className={s.laws} aria-labelledby="invest-legislation">
          <div className={s.lawsHead} data-rise>
            <p className={s.script}>{p.legislation.script}</p>
            <p className={s.lawsCount}>
              {p.legislation.acts.length}
              <span className={s.lawsCountUnit}>Acts in force</span>
            </p>
            <h2 id="invest-legislation" className={s.h2Small}>
              {p.legislation.title}
            </h2>
            <p className={s.lawsBody}>{p.legislation.body}</p>
          </div>

          <div className={s.lawsIndex}>
            <div className={s.filters} role="group" aria-label="Filter the Acts by category" data-rise>
              {['All', ...CATEGORIES].map((c) => (
                <button
                  key={c}
                  type="button"
                  className={s.filter}
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                >
                  {c}
                  <span className={s.filterCount}>
                    {c === 'All' ? p.legislation.acts.length : p.legislation.acts.filter((a) => a.category === c).length}
                  </span>
                </button>
              ))}
            </div>

            {YEARS.map((year) => {
              const acts = p.legislation.acts.filter(
                (a) => yearOf(a.no) === year && (category === 'All' || a.category === category),
              )
              if (!acts.length) return null
              return (
                <div key={year} className={s.year}>
                  <p className={s.yearNo} aria-hidden>
                    {year}
                  </p>
                  <ul className={s.lawList}>
                    {acts.map((a) => (
                      <li key={a.name + a.no}>
                        <a className={s.law} href={a.pdf} target="_blank" rel="noreferrer">
                          <span className={s.lawMeta}>
                            {a.no} · {a.category}
                          </span>
                          <span className={s.lawName}>{a.name}</span>
                          <span className={s.lawText}>{a.text}</span>
                          <span className={s.lawPdf}>
                            PDF
                            <svg viewBox="0 0 12 12" fill="none" aria-hidden>
                              <path d="M3 9l6-6M4 3h5v5" />
                            </svg>
                            <span className={s.srOnly}> ({p.legislation.download})</span>
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </section>

        {/* ── News: the latest dispatch large, the others listed beside it ── */}
        <section className={s.news} aria-labelledby="invest-news">
          <div className={s.newsHead} data-rise>
            <p className={s.script}>{p.news.script}</p>
            <h2 id="invest-news" className={s.h2}>
              {p.news.title}
            </h2>
          </div>
          <article className={s.newsLead} data-rise>
            <p className={s.newsDate}>{lead.date}</p>
            <h3 className={s.newsLeadTitle}>{lead.title}</h3>
          </article>
          <ul className={s.newsList}>
            {rest.map((n) => (
              <li key={n.title} className={s.newsItem} data-rise>
                <span className={s.newsDate}>{n.date}</span>
                <span className={s.newsTitle}>{n.title}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* ── The calendar: each event on a tan tile led by its date; the GMCA instruments on light tiles ── */}
        <section className={s.calendar} aria-labelledby="invest-calendar">
          <div className={s.newsHead} data-rise>
            <p className={s.script}>{p.calendar.script}</p>
            <h2 id="invest-calendar" className={s.h2Small}>
              {p.calendar.title}
            </h2>
          </div>
          <ul className={s.events}>
            {p.calendar.events.map((e) => {
              const [date = '', place = ''] = e.when.split(' · ')
              const [day, month, year] = date.split(' ')
              return (
                <li key={e.title} className={s.event} data-rise>
                  <canvas data-topo="251, 246, 238" className={s.motif} aria-hidden />
                  <p className={s.eventDay}>{day}</p>
                  <p className={s.eventMonth}>
                    {month} {year}
                  </p>
                  <p className={s.eventTitle}>{e.title}</p>
                  <p className={s.eventPlace}>{place}</p>
                </li>
              )
            })}
          </ul>
          <ul className={s.instruments}>
            {p.calendar.instruments.map((n) => (
              <li key={n.title} className={s.instrument} data-rise>
                <span className={s.newsDate}>{n.when}</span>
                <span className={s.instrumentTitle}>{n.title}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>

      {/* the calm page's footer, in its own section's colours */}
      <div className={closing.closing}>
        <CalmFooter />
      </div>
    </div>
  )
}
