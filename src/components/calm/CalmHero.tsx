'use client'

import { type CSSProperties, useEffect, useRef, useState } from 'react'

import { calm, hero } from '@/content/home'
import { gsap, SplitText, useGSAP } from '@/lib/gsap'
import { headerZone, refreshHeader, setHeroGone } from '@/lib/headerTheme'
import { useExperience } from '@/lib/store'

import { drawTopo } from '../intro/topo'
import { CalmButton } from './CalmButton'
import { cls } from './cls'
import { landing } from './introLanding'
import s from './CalmHero.module.css'
import type { Motion } from './motion'
import { currentStep, onStep } from './steps/deck'
import { EF, EI, EO } from './steps/ease'

/** The burgundy card in the middle of the opening (v1). Hidden 20 Dec 2026; set to true to bring it back. */
const SHOW_CARD: boolean = false

/**
 * The clouds over the opening's white (the user's own drawings), as small as in the user's recording and crossing the
 * whole screen from right to left like the birds, only slower (21 Dec 2026). Two heights, each with its own speed, so
 * clouds at one height never run into each other. `x` is where one is when the page opens (vw from the left), `cross`
 * the seconds for a whole crossing. The smallest goes with the long one beside it.
 */
const CLOUDS = [
  { src: 'long', size: 's', x: 22, top: '16.5svh', cross: 95 },
  { src: 'curl', size: 'm', x: 62, top: '17.4svh', cross: 95 },
  { src: 'long', size: 'l', x: 83, top: '18.4svh', cross: 95 },
  { src: 'curl', size: 'xs', x: 90.5, top: '17.7svh', cross: 95 },
  { src: 'curl', size: 's', x: 42, top: '25.5svh', cross: 120 },
  { src: 'long', size: 'l', x: 72, top: '24.5svh', cross: 120 },
  { src: 'long', size: 'm', x: 95, top: '26svh', cross: 120 },
] as const

/**
 * The calm version's hero, after the user's reference recording (15 Dec 2026): the film fills the screen and the
 * words sit centred. Since 17 Dec 2026 (feedback by section, 02 Hero): "Welcome to", the H1 "Gelephu, where Bhutan /
 * weaves its future" on two lines, and two buttons. The video arrives muted; sound comes on only with the toggle
 * (bottom left).
 * Motion v1: scrolling on, the hero scrolls away normally into the white section below; the film moves a little
 * slower than the page and the name drifts and fades.
 * Motion v2: it is the deck's first state (CalmDeck): stepping on, the next section slides up over it while it
 * fades and grows a little.
 */
/** filmIntro: the film preloader (CalmIntro) plays the same film first and starts this one when it hands over, so
 *  the file is fetched once, not twice at the same time. */
export function CalmHero({ motion = 'v1', filmIntro = false }: { motion?: Motion; filmIntro?: boolean }) {
  const root = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const soundBtn = useRef<HTMLButtonElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)
  const paneTopo = useRef<HTMLCanvasElement>(null)
  const [muted, setMuted] = useState(true)

  const toggleSound = () => {
    const v = video.current
    if (!v) return
    v.muted = !v.muted
    if (!v.muted && v.paused) v.play().catch(() => undefined)
    setMuted(v.muted)
  }

  // Server HTML can't carry React's `muted`, so some browsers block the autoplay; start it here.
  useEffect(() => {
    const v = video.current
    if (!v || filmIntro) return
    v.muted = true
    v.play().catch(() => undefined)
  }, [filmIntro])

  // ── Motion v1: scroll-driven ──
  // Opening after the user's reference (17 Dec 2026, the masterplan's first frame): a white ground with the faint
  // topo map and birds, the two title lines one at each end just above a wide band of the film. Scrolling on, the
  // section holds while the film opens to fill the screen (a clip, never a crop of the film itself); the birds fade, the
  // shade comes in, and the title and buttons settle in the film's middle. Then it scrolls away into the white
  // section below.
  useGSAP(
    () => {
      if (motion !== 'v1') return
      const q = gsap.utils.selector(root)
      const cue = [soundBtn.current].filter(Boolean)
      const el = root.current
      if (!el) return

      const draw = () => {
        const t = topo.current
        if (t) drawTopo(t, t.clientWidth, t.clientHeight)
        const c = paneTopo.current
        if (c) drawTopo(c, c.clientWidth, c.clientHeight, '246, 237, 211')
      }
      draw()
      window.addEventListener('resize', draw)

      // Header: dark over the white opening, light once the film's top edge has passed behind its words.
      let open = 0
      const offZone = headerZone(el, () => (open > 0.64 ? 'light' : 'dark'))

      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!still) {
        const tl = gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: el,
              start: 'top top',
              end: () => `+=${window.innerHeight * 1.2}`,
              scrub: 0.8,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                open = self.progress
                refreshHeader()
              },
            },
          })
          .fromTo(
            q(`${cls(s.band)}`),
            { clipPath: 'inset(41% 10px 10px 10px)' },
            { clipPath: 'inset(0% 0px 0px 0px)', duration: 0.7, ease: 'power1.inOut' },
            0,
          )
          .to(
            q(`${cls(s.birds)}, ${cls(s.clouds)}${SHOW_CARD ? `, ${cls(s.split)}` : ''}`),
            { autoAlpha: 0, y: () => -window.innerHeight * 0.08, duration: 0.35 },
            0,
          )
          .fromTo(q(`${cls(s.shade)}`), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 0.08)
          .to({}, { duration: 0.1 })
        // Without the card, the title and the buttons stay, laid out as they are, and settle in the middle of the open
        // film. There are two copies moving as one: the dark one lies under the film, the light one inside it (cut by
        // the same clip), so the letters change colour exactly along the film's edge.
        const rows = q(cls(s.row)) as HTMLElement[]
        const band = q(cls(s.band))[0] as HTMLElement | undefined
        const row = rows[0]
        if (row && band) {
          tl.fromTo(
            rows,
            { y: 0 },
            {
              // in the middle; on a phone a bit below it (user, 22 Dec 2026)
              y: () =>
                window.matchMedia('(max-width: 700px)').matches
                  ? band.offsetHeight * 0.6 - (row.offsetTop + row.offsetHeight / 2)
                  : window.innerHeight / 2 - (row.offsetTop + row.offsetHeight / 2),
              duration: 0.6,
              ease: 'power1.inOut',
              immediateRender: false,
            },
            0.1,
          )
          // Only the copy that mostly shows can be clicked and tabbed to.
          const [under, over] = rows.map((r) => r.querySelector(cls(s.actions)))
          let onFilm = false
          tl.eventCallback('onUpdate', () => {
            const edge = (parseFloat(getComputedStyle(band).clipPath.slice(6)) / 100) * band.offsetHeight
            const r = (over ?? row).getBoundingClientRect()
            const now = edge < r.top - band.getBoundingClientRect().top + r.height / 2
            if (now === onFilm) return
            onFilm = now
            under?.toggleAttribute('inert', now)
            over?.toggleAttribute('inert', !now)
          })
        }
        if (SHOW_CARD)
          tl.to(
            q(`${cls(s.paneText)}`),
            { autoAlpha: 0, y: -12, duration: 0.14, ease: 'power1.in' },
            0.02,
          ).to(q(`${cls(s.pane)}`), { autoAlpha: 0, duration: 0.35 }, 0.1)
      }

      // The film plays and the sound toggle shows only while the hero is on screen.
      gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom top',
          onUpdate: (self) => setHeroGone(self.progress > 0.9),
          onLeave: () => {
            video.current?.pause()
            gsap.to(soundBtn.current, { autoAlpha: 0, duration: 0.3 })
          },
          onEnterBack: () => {
            video.current?.play().catch(() => undefined)
            gsap.to(soundBtn.current, { autoAlpha: 1, duration: 0.3 })
          },
        },
      })

      const enter = () => {
        // The hero rises over the loader (Intro exit="rise"); its band and titles start lower and settle with it.
        if (!still && !landing.film) {
          gsap.fromTo(
            q(`${cls(s.band)}, ${SHOW_CARD ? cls(s.split) : `${cls(s.row)}:not([data-on-film])`}`),
            { y: () => window.innerHeight * 0.22 },
            { y: 0, duration: 1.3, ease: 'power3.inOut', clearProps: 'transform' },
          )
        }
        // After the film preloader (CalmIntro) the film is already in place; the words come in as the loader's did:
        // letter by letter, each rising out of its word, then the buttons.
        if (!still && landing.film) {
          for (const title of q(cls(s.title)) as HTMLElement[]) {
            const split = SplitText.create(title, { type: 'words,chars', mask: 'words' })
            gsap.fromTo(
              split.chars,
              { yPercent: 105 },
              {
                yPercent: 0,
                duration: 0.68,
                ease: 'power2.out',
                stagger: 0.026,
                delay: 0.28,
                onComplete: () => split.revert(),
              },
            )
          }
          gsap.fromTo(
            q(cls(s.actions)),
            { autoAlpha: 0, y: 14 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.75,
              delay: 1.15,
              ease: 'sine.out',
              clearProps: 'transform,opacity,visibility',
            },
          )
        }
        gsap.fromTo(cue, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, delay: 0.8, ease: 'power1.out' })
      }

      const cleanup = () => {
        window.removeEventListener('resize', draw)
        offZone()
      }
      const phase = useExperience.getState().intro
      if (phase !== 'loading') {
        gsap.set(cue, { autoAlpha: 1 })
        return cleanup
      }
      const unsub = useExperience.subscribe((st, prevSt) => {
        if (st.intro === 'reveal' && prevSt.intro === 'loading') {
          enter()
          unsub()
        }
      })
      return () => {
        unsub()
        cleanup()
      }
    },
    { scope: root, dependencies: [motion] },
  )

  // ── Motion v2: the stepped deck ──
  useGSAP(
    () => {
      if (motion !== 'v2') return
      const q = gsap.utils.selector(root)
      const btn = soundBtn.current
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      // On the hero the film plays and the sound toggle shows; on any other state the film rests and the toggle
      // fades away (content fading out: 400 ms, EF; fading in: as words that stay in place, 450 ms ease-out).
      const show = (on: boolean) => {
        if (on) video.current?.play().catch(() => undefined)
        else video.current?.pause()
        if (btn)
          gsap.to(btn, {
            autoAlpha: on ? 1 : 0,
            duration: still ? 0 : on ? 0.45 : 0.4,
            delay: on && !still ? 0.06 : 0,
            ease: on ? EO : EF,
            overwrite: true,
          })
      }
      const offStep = onStep((d) => {
        setHeroGone(d.state > 0)
        show(d.state === 0)
      })

      // First load: the hero rises over the loader (Intro exit="rise"): its film and shade rise together from
      // 0.276 of the screen's height below to rest over 1600 ms (EI). Its words do not move: they fade in with
      // the deck's `on` (CalmHero.module.css).
      const enter = () => {
        if (!still && !landing.film)
          gsap.fromTo(
            q(`${cls(s.media)}, ${cls(s.shade)}`),
            { y: () => window.innerHeight * 0.276 },
            { y: 0, duration: 1.6, ease: EI, clearProps: 'transform' },
          )
        show(currentStep()?.state === 0)
      }

      const phase = useExperience.getState().intro
      if (phase !== 'loading') {
        show(currentStep()?.state === 0)
        return offStep
      }
      const unsub = useExperience.subscribe((st, prevSt) => {
        if (st.intro === 'reveal' && prevSt.intro === 'loading') {
          enter()
          unsub()
        }
      })
      return () => {
        unsub()
        offStep()
      }
    },
    { scope: root, dependencies: [motion] },
  )

  const media = hero.media
  const film = (
    <div className={s.media}>
      {media?.type === 'video' && (
        <video
          ref={video}
          src={media.src}
          poster={media.poster}
          autoPlay={!filmIntro}
          muted
          loop
          playsInline
          preload={filmIntro ? 'none' : 'auto'}
          data-intro-wait={filmIntro ? undefined : ''}
        />
      )}
      {media?.type === 'image' && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={media.src} alt="" data-intro-wait />
      )}
      {!media && <div className={s.placeholder} aria-hidden />}
    </div>
  )
  const words = (
    <>
      <span className={s.lead}>{calm.hero.lead}</span>{' '}
      {calm.hero.title.map((line, i) => (
        <span key={line} className={s.line}>
          {i > 0 && ' '}
          {line}
        </span>
      ))}
    </>
  )
  const actions = (tone: 'light' | 'dark', inert = false) => (
    <div className={s.actions} inert={inert}>
      <CalmButton href={calm.hero.actions.primary.href} label={calm.hero.actions.primary.label} tone={tone} />
      <CalmButton
        href={motion === 'v2' ? '#welcome' : calm.hero.actions.secondary.href}
        label={calm.hero.actions.secondary.label}
        tone={tone}
        variant="outline"
      />
    </div>
  )
  return (
    <>
      {motion === 'v1' ? (
        <section data-layer data-nav-clear ref={root} id="top" className={`${s.hero} ${s.v1}`}>
          <div className={s.sticky}>
            <canvas ref={topo} className={s.topo} aria-hidden />
            <div className={s.clouds} aria-hidden>
              {CLOUDS.map((c, i) => (
                <div
                  key={i}
                  className={s.cloud}
                  data-size={c.size}
                  style={
                    {
                      '--x': c.x,
                      top: c.top,
                      animationDuration: `${c.cross}s`,
                      // the crossing runs from 105vw to -20vw
                      animationDelay: `${(-c.cross * (105 - c.x)) / 125}s`,
                    } as CSSProperties
                  }
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/images/calm/cloud-${c.src}.svg`}
                    alt=""
                    style={{ animationDelay: `${-i * 2.3}s` }}
                  />
                </div>
              ))}
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={s.birds} src="/images/calm/birds-dark.svg" alt="" aria-hidden />
            {/* Title and buttons, dark, under the film; the light copy inside the film shows where the film covers it. */}
            {!SHOW_CARD && (
              <div className={s.row}>
                <h1 className={s.title}>{words}</h1>
                {actions('light')}
              </div>
            )}
            {/* The film: full screen, clipped to a wide band at first; it opens to fill the screen on scroll. */}
            <div className={s.band}>
              {film}
              <div className={s.shade} aria-hidden />
              {!SHOW_CARD && (
                <div className={s.row} data-on-film>
                  <div className={s.title} aria-hidden>
                    {words}
                  </div>
                  {actions('dark', true)}
                </div>
              )}
            </div>
            {/* The only H1. Card hidden (user, 20 Dec 2026): the title whole at the left, the buttons at the right.
                With the card: the first line at the left, the second at the right, the buttons in the card. */}
            {SHOW_CARD ? (
              <>
                <h1 className={s.split}>
                  <span className={s.left}>
                    <span className={s.lead}>{calm.hero.lead}</span> {calm.hero.title[0]}
                  </span>{' '}
                  <span className={s.right}>{calm.hero.title.slice(1).join(' ')}</span>
                </h1>
                {/* The burgundy card in the middle, as in the masterplan: one full-screen layer cut to the card, with
                the light topo lines and the birds turning white as they cross it. It dissolves as the film opens;
                the buttons stay in the middle, on the film. */}
                <div className={s.pane} aria-hidden>
                  <canvas ref={paneTopo} className={s.paneTopo} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={s.birds} src="/images/calm/birds-white.svg" alt="" />
                </div>
                <div className={s.paneInner}>
                  <p className={s.paneText}>{calm.hero.card}</p>
                  {actions('dark')}
                </div>
              </>
            ) : null}
          </div>
        </section>
      ) : (
        <section data-layer data-nav-clear data-tone="dark" ref={root} id="top" className={s.hero}>
          <div className={s.card}>
            {film}
            {/* Shades the top, middle and bottom so header, title and cue stay readable on any footage. */}
            <div className={s.shade} aria-hidden />

            {/* The words (feedback by section, 02 Hero, 17 Dec 2026): "Welcome to" in the script, the H1 in Lora
              capitals on exactly two lines, then two buttons side by side. The only H1 on the page. */}
            <div className={s.heading}>
              <h1 className={s.h1}>
                <span className={s.lead}>{calm.hero.lead}</span>{' '}
                {/* a space between the lines, so the heading reads "…Bhutan weaves…" to screen readers and search */}
                {calm.hero.title.map((line, i) => (
                  <span key={line} className={s.line}>
                    {i > 0 && ' '}
                    {line}
                  </span>
                ))}
              </h1>
              {actions('dark')}
            </div>
          </div>
        </section>
      )}

      {/* Sound toggle, bottom left: only a speaker icon, with waves when the sound is on, a cross when off. */}
      {media?.type === 'video' && (
        <button
          ref={soundBtn}
          type="button"
          className={s.sound}
          data-muted={muted}
          onClick={toggleSound}
          aria-pressed={!muted}
          aria-label={muted ? hero.unmute : hero.mute}
          title={muted ? hero.unmute : hero.mute}
        >
          <svg className={s.speaker} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M3.5 9.5h3.5L12 5.5v13l-5-4H3.5z"
              fill="currentColor"
              stroke="currentColor"
              strokeLinejoin="round"
            />
            {muted ? (
              <path
                d="M16 9.5l5 5M21 9.5l-5 5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.5a7.8 7.8 0 0 1 0 11"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
      )}
    </>
  )
}
