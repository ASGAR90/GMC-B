'use client'

import { useEffect, useRef, useState } from 'react'

import { calm, hero } from '@/content/home'
import { gsap, useGSAP } from '@/lib/gsap'
import { setHeroGone } from '@/lib/headerTheme'
import { useExperience } from '@/lib/store'

import { CalmButton } from './CalmButton'
import { cls } from './cls'
import s from './CalmHero.module.css'
import type { Motion } from './motion'
import { currentStep, onStep } from './steps/deck'
import { EF, EI, EO } from './steps/ease'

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
export function CalmHero({ motion = 'v1' }: { motion?: Motion }) {
  const root = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const soundBtn = useRef<HTMLButtonElement>(null)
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
    if (!v) return
    v.muted = true
    v.play().catch(() => undefined)
  }, [])

  // ── Motion v1: scroll-driven ──
  useGSAP(
    () => {
      if (motion !== 'v1') return
      const q = gsap.utils.selector(root)
      const cue = [soundBtn.current].filter(Boolean)
      const heading = q(`${cls(s.heading)}`)

      // Scrolling out, as in the user's recording (16 Dec 2026): nothing sweeps over the hero. It scrolls away
      // normally into the white section below, while the film moves a little slower than the page and the name
      // drifts and fades.
      // Motion only when the visitor has not asked for less. (A plain check, not gsap.matchMedia: its nested
      // contexts made GSAP's cleanup loop forever on hot reload, filling the dev overlay with errors.)
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: root.current,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.8,
              onUpdate: (self) => setHeroGone(self.progress > 0.55),
            },
          })
          .to(heading, { y: () => window.innerHeight * 0.3, autoAlpha: 0, duration: 0.7 }, 0)
          .fromTo(q(`${cls(s.media)}`), { y: 0 }, { y: () => window.innerHeight * 0.35, duration: 1 }, 0)
      }

      // The film plays and the sound toggle shows only while the hero is on screen.
      gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: 'bottom top',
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
        // The hero rises over the loader with a clean edge (Intro exit="rise"); its picture and name start
        // lower and settle with it, slower than the edge, as between the hero and the next section.
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          gsap.fromTo(
            q(`${cls(s.media)}, ${cls(s.heading)}`),
            { y: () => window.innerHeight * 0.22 },
            { y: 0, duration: 1.3, ease: 'power3.inOut', clearProps: 'transform' },
          )
        }
        gsap.fromTo(cue, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, delay: 0.8, ease: 'power1.out' })
      }

      const phase = useExperience.getState().intro
      if (phase !== 'loading') {
        gsap.set(cue, { autoAlpha: 1 })
        return
      }
      const unsub = useExperience.subscribe((st, prevSt) => {
        if (st.intro === 'reveal' && prevSt.intro === 'loading') {
          enter()
          unsub()
        }
      })
      return unsub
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
        if (!still)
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
  return (
    <>
      <section data-layer data-tone="dark" ref={root} id="top" className={s.hero}>
        <div className={s.card}>
          <div className={s.media}>
            {media?.type === 'video' && (
              <video
                ref={video}
                src={media.src}
                poster={media.poster}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                data-intro-wait
              />
            )}
            {media?.type === 'image' && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={media.src} alt="" data-intro-wait />
            )}
            {!media && <div className={s.placeholder} aria-hidden />}
          </div>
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
            <div className={s.actions}>
              <CalmButton href={calm.hero.actions.primary.href} label={calm.hero.actions.primary.label} tone="dark" />
              <CalmButton
                href={calm.hero.actions.secondary.href}
                label={calm.hero.actions.secondary.label}
                tone="dark"
                variant="outline"
              />
            </div>
          </div>
        </div>
      </section>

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
