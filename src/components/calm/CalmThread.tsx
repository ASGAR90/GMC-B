'use client'

import { useEffect, useRef } from 'react'

import { calm } from '@/content/home'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { QUALITY, useExperience } from '@/lib/store'

import s from './CalmThread.module.css'
import { setTone } from './tone'

const thread = calm.thread

/** The floating blue poppies: hidden 16 Dec 2026 at the user's request. Their code stays; true brings them back. */
const SHOW_POPPIES = false

/** The maroon cards with a shaped picture window (first round, 16 Dec 2026): replaced the same day by the thread
 *  export's plain glass cards at the user's request. Their code and styles stay; true brings the windows back. */
const WINDOWS = false

/** Each card's window, in order (ids of the clip paths drawn below): one shape per path. */
const SHAPES = ['quatrefoil', 'arch', 'circle', 'flower', 'pointed'] as const

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * "Your thread starts here" (16 Dec 2026), after the eight priority sectors.
 *
 * Laid out after the user's reference (the main site's Take part): the lead-in in Lora Italic and the title large on
 * the left, the five paths as cards stepping down to the right, three over two. The cards are the thread export's: one
 * joined grid of hairlines, square corners, a deep translucent maroon over the picture (blurred through it), the name
 * at the top, the line and the call to action at the bottom with a gold arrow. Behind it all Project 108's stupa in
 * the forest, softly shaded so the words read (CalmThreadBackdrop, on the investor section's held ground so it fades
 * in evenly with no edge, the calm hand-off). The nav turns light while the picture is under it.
 * The export's blue poppies are kept behind SHOW_POPPIES, the earlier shaped windows behind WINDOWS.
 */
export function CalmThread() {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const tier = useExperience((st) => st.tier)
  const reduced = useExperience((st) => st.reducedMotion)

  // The poppies (hidden): three.js loads when the section first comes near; frames only while it is on screen.
  useEffect(() => {
    const el = canvas.current
    const section = root.current
    if (!SHOW_POPPIES || !el || !section || tier === null || tier === 0) return
    const q = QUALITY[tier]
    type Scene = ReturnType<(typeof import('./threadPoppies'))['createPoppies']>
    let scene: Scene | null = null
    let raf = 0
    let visible = false
    let loading = false
    let disposed = false
    let shownAt = -1

    const frame = (now: number) => {
      raf = visible && scene ? requestAnimationFrame(frame) : 0
      if (!scene) return
      if (shownAt < 0) shownAt = now
      scene.render((now - shownAt) / 1000)
    }
    const start = () => {
      if (!raf && visible && scene) raf = requestAnimationFrame(frame)
    }
    const load = () => {
      if (loading) return
      loading = true
      void import('./threadPoppies').then(({ createPoppies }) => {
        if (disposed) return
        scene = createPoppies(el, {
          // fewer and smaller than in the export, so they do not crowd the words; smaller still on phones
          count: window.innerWidth < 768 ? 4 : 8,
          size: window.innerWidth < 768 ? 0.42 : 0.62,
          reduced,
          maxDpr: q.dpr[1],
          antialias: q.antialias,
        })
        start()
      })
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = !!entry?.isIntersecting
        if (visible) {
          load()
          start()
        } else shownAt = -1
      },
      { rootMargin: '0px 0px -15% 0px' },
    )
    io.observe(section)
    const ro = new ResizeObserver(() => scene?.resize())
    ro.observe(el)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      scene?.dispose()
    }
  }, [tier, reduced])

  useGSAP(
    () => {
      const section = root.current
      if (!section) return
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const backdrop = document.querySelector<HTMLElement>('[data-thread-backdrop]')
      const leaving = document.querySelector<HTMLElement>('[data-thread-leave]')

      // The calm hand-off: the sectors' contents fade out while the held ground turns evenly from white to the
      // blurred fields (the backdrop sits on that held ground, so no edge crosses the screen); then the words and
      // cards come in on it. Back the same way.
      if (still && backdrop) gsap.set(backdrop, { autoAlpha: 1 })
      if (still) {
        ScrollTrigger.create({
          trigger: section,
          start: 'top top+=40',
          end: 'bottom top+=40',
          onToggle: (self) => setTone('calmNav', self.isActive ? 'light' : null),
          onKill: () => setTone('calmNav', null),
        })
        return
      }
      const span = { trigger: section, start: 'top 95%', end: 'top 35%', scrub: 0.6, refreshPriority: -1 }
      if (backdrop)
        gsap.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, ease: 'none', scrollTrigger: span })
      if (leaving)
        gsap.fromTo(
          leaving,
          { autoAlpha: 1 },
          {
            autoAlpha: 0,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: { ...span, end: 'top 60%' },
          },
        )

      // the picture is dark enough under the nav for its light tone: from when it is mostly in until it fades out
      ScrollTrigger.create({
        trigger: section,
        start: 'top 50%',
        end: 'bottom 65%',
        refreshPriority: -1,
        onToggle: (self) => setTone('calmNav', self.isActive ? 'light' : null),
        // re-said on every step here, so a section above still settling its own tone cannot take it back
        onUpdate: (self) => self.isActive && setTone('calmNav', 'light'),
        onKill: () => setTone('calmNav', null),
      })

      // The calm entrance: the heading rises and fades in line by line, then the cards one after another.
      const q = gsap.utils.selector(root)
      const rise = { y: 0, autoAlpha: 1, ease: 'power2.out' }
      gsap
        .timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 45%',
            toggleActions: 'play none none reverse',
            // made before the investor section's pins above it (a child's effects run first): measure after them
            refreshPriority: -1,
          },
        })
        .fromTo(q(`.${s.head} > *`), { y: 28, autoAlpha: 0 }, { ...rise, duration: 1, stagger: 0.1 }, 0)
        .fromTo(q(`.${s.path}`), { y: 40, autoAlpha: 0 }, { ...rise, duration: 1.1, stagger: 0.1 }, 0.3)
    },
    { scope: root },
  )

  return (
    <section
      ref={root}
      className={s.thread}
      aria-labelledby="calm-thread-title"
      // the close of the page (CalmClosing) fades this out as it arrives
      data-closing-leave
    >
      {SHOW_POPPIES && <canvas ref={canvas} className={s.poppies} aria-hidden />}

      {/* The windows' shapes, in the card's own box (0..1) */}
      {WINDOWS && (
        <svg className={s.defs} aria-hidden focusable="false">
          <defs>
            <clipPath id="thread-quatrefoil" clipPathUnits="objectBoundingBox">
              <circle cx="0.5" cy="0.27" r="0.27" />
              <circle cx="0.73" cy="0.5" r="0.27" />
              <circle cx="0.5" cy="0.73" r="0.27" />
              <circle cx="0.27" cy="0.5" r="0.27" />
              <rect x="0.27" y="0.27" width="0.46" height="0.46" />
            </clipPath>
            <clipPath id="thread-arch" clipPathUnits="objectBoundingBox">
              <path d="M0.08,1 L0.08,0.42 A0.42,0.42 0 0 1 0.92,0.42 L0.92,1 Z" />
            </clipPath>
            <clipPath id="thread-circle" clipPathUnits="objectBoundingBox">
              <circle cx="0.5" cy="0.5" r="0.5" />
            </clipPath>
            <clipPath id="thread-flower" clipPathUnits="objectBoundingBox">
              <circle cx="0.5" cy="0.5" r="0.33" />
              {Array.from({ length: 8 }, (_, k) => {
                const a = (k / 8) * Math.PI * 2
                return (
                  <circle
                    key={k}
                    cx={(0.5 + Math.cos(a) * 0.31).toFixed(4)}
                    cy={(0.5 + Math.sin(a) * 0.31).toFixed(4)}
                    r="0.19"
                  />
                )
              })}
            </clipPath>
            <clipPath id="thread-pointed" clipPathUnits="objectBoundingBox">
              <path d="M0.1,1 L0.1,0.56 C0.1,0.3 0.34,0.18 0.5,0 C0.66,0.18 0.9,0.3 0.9,0.56 L0.9,1 Z" />
            </clipPath>
          </defs>
        </svg>
      )}

      {/* held on screen for a rest once it has landed, before the next section takes over */}
      <div className={s.stage}>
        <div className={s.layout}>
          <header className={s.head}>
            <p className={s.script}>{thread.script}</p>
            <h2 id="calm-thread-title" className={s.title}>
              {thread.title}
            </h2>
            <p className={s.body}>{thread.body}</p>
          </header>

          <ul className={s.paths}>
            {thread.paths.map((p, i) => (
              <li key={p.name} className={s.path}>
                <a className={s.card} href={p.href} data-window={WINDOWS || undefined}>
                  {WINDOWS && (
                    <>
                      <span className={s.top} aria-hidden>
                        <span>{pad(i + 1)}</span>
                        <span className={s.hole} />
                        <span>/ {pad(thread.paths.length)}</span>
                      </span>
                      <span className={s.window}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          className={s.pic}
                          src={p.image}
                          alt=""
                          loading="lazy"
                          style={{ clipPath: `url(#thread-${SHAPES[i % SHAPES.length]})` }}
                        />
                      </span>
                    </>
                  )}
                  <h3 className={s.name}>{p.name}</h3>
                  <span className={s.words}>
                    <span className={s.text}>{p.text}</span>
                    <span className={s.cta}>
                      {p.cta}
                      <svg className={s.arrow} viewBox="0 0 24 12" fill="none" aria-hidden>
                        <path d="M0 6h22M17 1l5 5-5 5" />
                      </svg>
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/** The blurred fields behind the cards, placed on the investor section's held ground (see CalmInvest's backdrop). */
export function CalmThreadBackdrop() {
  return (
    <div className={s.backdrop} data-thread-backdrop aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={s.backdropImg} src={thread.backdrop} alt="" />
    </div>
  )
}
