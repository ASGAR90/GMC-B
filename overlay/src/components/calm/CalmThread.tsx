'use client'

/*
 * GMC-B overlay (user, 16 Dec 2026): "Your thread starts here" in version 1's blue-flower design (the GMC site's
 * Chapters thread, exported to /Volumes/Work Station/GMC/exports/thread-section), with the calm version's words and
 * links (calm.thread in src/content/home.ts). Replaces GMC-V2's CalmThread on every sync.
 * Kept from GMC-V2's CalmThread: the held screen, the even hand-off from the sectors (the backdrop on CalmInvest's
 * held ground), the entrance, and the poppies' loading (threadPoppies.ts, quality tiers).
 * From version 1: the blue poppies and rising bubbles, the blue glass cards three over two, Belleza and Belanosima.
 * The ground is the calm cream, not version 1's blue gradient (user, 16 Dec 2026). Not brought over: V1's torn top edge (the calm hand-off is an even fade, no edge).
 */
import { Belanosima } from 'next/font/google'
import localFont from 'next/font/local'
import { useEffect, useRef } from 'react'

import { calm } from '@/content/home'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { QUALITY, useExperience } from '@/lib/store'

import s from './CalmThread.module.css'
import { setTone } from './tone'

const belleza = localFont({
  src: '../../styles/fonts/Belleza-Regular.ttf',
  variable: '--font-thread-display',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
})
const belanosima = Belanosima({ variable: '--font-thread-sans', subsets: ['latin'], weight: '400' })

const thread = calm.thread

/** Small bubble rings rising at their own pace; deterministic so server and client agree. */
const BUBBLES = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 37 + 11) % 97}%`,
  size: 6 + ((i * 7) % 9),
  duration: `${16 + ((i * 5) % 11)}s`,
  delay: `${-((i * 13) % 20)}s`,
}))

export function CalmThread() {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const tier = useExperience((st) => st.tier)
  const reduced = useExperience((st) => st.reducedMotion)

  // The poppies: three.js loads when the section first comes near; frames only while it is on screen.
  useEffect(() => {
    const el = canvas.current
    const section = root.current
    if (!el || !section || tier === null || tier === 0) return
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
          // version 1's count and size
          count: window.innerWidth < 768 ? 7 : 14,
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
      // cream (the backdrop sits on that held ground, so no edge crosses the screen); then the words and cards come
      // in on it. Back the same way.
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
      if (backdrop) gsap.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, ease: 'none', scrollTrigger: span })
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

      ScrollTrigger.create({
        trigger: section,
        start: 'top 50%',
        end: 'bottom 65%',
        refreshPriority: -1,
        onToggle: (self) => setTone('calmNav', self.isActive ? 'light' : null),
        onUpdate: (self) => self.isActive && setTone('calmNav', 'light'),
        onKill: () => setTone('calmNav', null),
      })

      // The entrance, tied to the scroll and overlapping the sectors' fade-out (user, 16 Dec 2026: "make the
      // section transition smoother"), so the screen is never left empty between the two: the heading lines, then
      // the cards, rise in while the sectors are still leaving.
      const q = gsap.utils.selector(root)
      gsap
        .timeline({
          defaults: { ease: 'power1.out' },
          scrollTrigger: { trigger: section, start: 'top 80%', end: 'top 15%', scrub: 0.8, refreshPriority: -1 },
        })
        .fromTo(q(`.${s.head} > *`), { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, stagger: 0.15 }, 0)
        .fromTo(q(`.${s.path}`), { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, stagger: 0.12 }, 0.35)
        // the poppies come in with the words instead of before them
        .fromTo(q(`.${s.poppies}, .${s.bubbles}`), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2 }, 0)
    },
    { scope: root },
  )

  return (
    <section
      ref={root}
      className={`${s.thread} ${belleza.variable} ${belanosima.variable}`}
      aria-labelledby="calm-thread-title"
      data-tone="light"
      // the close of the page (CalmClosing) fades this out as it arrives
      data-closing-leave
    >
      {/* held on screen for a rest once it has landed, before the next section takes over */}
      <div className={s.stage}>
        {/* Bhutan's national flower, the blue poppy, floating behind the cards (three.js) */}
        <canvas ref={canvas} className={s.poppies} aria-hidden />
        <div className={s.bubbles} aria-hidden>
          {BUBBLES.map((b, i) => (
            <span
              key={i}
              className={s.bubble}
              style={{ left: b.left, width: b.size, height: b.size, animationDuration: b.duration, animationDelay: b.delay }}
            />
          ))}
        </div>

        <div className={s.layout}>
          <header className={s.head}>
            <p className={s.script}>{thread.script}</p>
            <h2 id="calm-thread-title" className={s.title}>
              {thread.title}
            </h2>
            <p className={s.body}>{thread.body}</p>
          </header>

          {/* one joined grid: hairline dividers, no gaps, square corners, a deep translucent blue */}
          <ul className={s.paths}>
            {thread.paths.map((p) => (
              <li key={p.name} className={s.path}>
                <a className={s.card} href={p.href}>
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

/** The calm cream (user, 16 Dec 2026), on the investor section's held ground (see CalmInvest's backdrop). */
export function CalmThreadBackdrop() {
  return <div className={s.backdrop} data-thread-backdrop data-tone="light" aria-hidden />
}
