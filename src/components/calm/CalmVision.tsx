'use client'

import { useEffect, useRef } from 'react'

import { calm, vision } from '@/content/home'
import { gsap, useGSAP } from '@/lib/gsap'

import { CalmButton } from './CalmButton'
import { cls } from './cls'
import { startInkRiver } from './inkRiver'
import type { Motion } from './motion'
import { darkWhile } from './tone'
import s from './CalmVision.module.css'
import { holdTopo } from './topoGround'

/** The photo credit under the portrait. Hidden 20 Dec 2026 while the real credit is to come; set to true to show it. */
const SHOW_CREDIT: boolean = false

/** The river's way through the section, in widths and screens (0 = the section's top), clear of the words: in above the
 *  title, down the left past the line at its side, behind the pictures, out under the line on the right. */
const RIVER: [number, number][] = [
  [1.06, -0.295],
  [1.1, -0.25],
  [1.07, -0.195],
  [0.95, -0.165],
  [0.78, -0.15],
  [0.6, -0.115],
  [0.42, -0.07],
  [0.24, -0.02],
  [0.11, 0.06],
  [0.07, 0.16],
  [0.12, 0.27],
  [0.25, 0.36],
  [0.42, 0.44],
  [0.6, 0.51],
  [0.76, 0.575],
  [0.9, 0.61],
  [1.06, 0.625],
]

/**
 * The calm version's third section: His Majesty's vision. Since 20 Dec 2026 after the user's reference: the portrait
 * in the middle, whole and still, two related pictures turned a little behind it, the title large across its top
 * edge (above his head: light on the picture, dark on the white), who and when at the sides, and the address with
 * its link centred below.
 *
 * Motion v1: the section fades in as it comes up with the portrait alone. Once it has landed it holds, the two
 * pictures slide out from behind the portrait, and the title and the words dissolve in.
 * Motion v2 (the stepped deck): the title and the words come in by CSS once the deck marks it `on`.
 *
 * `river` (user, 20 Dec 2026, a trial): the second section's river carries on here. It left that scene at the right
 * edge; it turns just off the screen, comes back in a little lower, winds down the left and goes out again on the
 * right behind the pictures, painted by the scroll (desktop, motion v1).
 */
export function CalmVision({ motion = 'v1', river = false }: { motion?: Motion; river?: boolean }) {
  const root = useRef<HTMLElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)
  const riverBox = useRef<HTMLDivElement>(null)
  const riverCanvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const track = root.current
    const sec = riverBox.current
    const cv = riverCanvas.current
    if (!river || !track || !sec || !cv || !window.matchMedia('(min-width: 901px)').matches) return
    return startInkRiver({
      track,
      sec,
      cv,
      // the canvas starts above the section, where the last scene's river leaves (70.5% down that scene)
      course: (w, h) => {
        const above = -sec.offsetTop
        const screen = h - above
        return RIVER.map(([x, y]) => [x * w, above + y * screen])
      },
      // from the moment the last scene lets go, until a little after this one has landed
      progress: () => (1 - track.getBoundingClientRect().top / window.innerHeight) / 1.35,
    })
  }, [river])

  useGSAP(
    () => {
      const q = gsap.utils.selector(root)

      // The faint topo map behind everything, faded out towards the middle (as on the home page).
      const letTopoGo = holdTopo(topo.current)
      // Motion v2: the deck brings it in and marks it `on`; its words and the flower come in by CSS.
      if (motion !== 'v1') return letTopoGo

      // Nav and line mark turn dark while this light section is under them.
      darkWhile(root.current, 'calmNav', 'top top+=40', 'bottom top+=40')
      darkWhile(root.current, 'calmMark', 'top bottom-=60', 'bottom bottom-=60')

      // Motion only when the visitor has not asked for less. (A plain check, not gsap.matchMedia: its nested
      // contexts made GSAP's cleanup loop forever on hot reload, filling the dev overlay with errors.)
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // Coming in after the second section (as in the user's recording, 16 Dec 2026): on the same white, the
        // whole section fades in as it comes up, rather than sliding in with an edge.
        gsap.fromTo(
          q(`${cls(s.stage)}`),
          { autoAlpha: 0 },
          {
            autoAlpha: 1,
            ease: 'power1.inOut',
            scrollTrigger: { trigger: root.current, start: 'top 85%', end: 'top 15%', scrub: 0.6 },
          },
        )

        // Landed: the portrait opens, then the title (both copies as one) and the words dissolve in.
        gsap
          .timeline({
            scrollTrigger: {
              trigger: root.current,
              // on a phone the section is not held: its words come in while it is still coming up, so no screen of
              // it stands empty
              start: window.matchMedia('(max-width: 900px)').matches ? 'top 45%' : 'top 6%',
              toggleActions: 'play none none reverse',
            },
          })
          .fromTo(
            q(cls(s.sideL)),
            { xPercent: 55, rotation: 0, autoAlpha: 0 },
            { xPercent: 0, rotation: -4, autoAlpha: 1, duration: 1.5, ease: 'power3.out' },
            0.1,
          )
          .fromTo(
            q(cls(s.sideR)),
            { xPercent: -55, rotation: 0, autoAlpha: 0 },
            { xPercent: 0, rotation: 4, autoAlpha: 1, duration: 1.5, ease: 'power3.out' },
            0.1,
          )
          .fromTo(
            q(`${cls(s.title)}, ${cls(s.titleOn)}`),
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 1, ease: 'power1.inOut' },
            0.5,
          )
          .fromTo(
            q(`${cls(s.who)}, ${cls(s.when)}, ${cls(s.credit)}, ${cls(s.copy)} > *`),
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.9, ease: 'power1.inOut', stagger: 0.07 },
            0.9,
          )
      }

      return () => {
        letTopoGo()
      }
    },
    { scope: root, dependencies: [motion] },
  )

  return (
    <section
      data-layer
      data-tone="light"
      ref={root}
      id="vision"
      className={s.vision}
      data-river={river || undefined}
      aria-labelledby="calm-vision-title"
    >
      {river && (
        <div className={s.river} aria-hidden>
          <div className={s.riverHold}>
            <div ref={riverBox} className={s.riverBox}>
              <canvas ref={riverCanvas} />
            </div>
          </div>
        </div>
      )}
      <div className={s.stage}>
        <canvas ref={topo} className={s.topo} aria-hidden />
        <p className={s.script}>{vision.script}</p>
        <h2 id="calm-vision-title" className={s.title}>
          {vision.title.join(' ')}
        </h2>

        <div className={s.row}>
          <p className={s.who}>{calm.vision.who}</p>
          <figure className={s.portrait}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={s.sideL} src={calm.vision.inset.src} alt={calm.vision.inset.alt} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={s.sideR} src={calm.vision.work.src} alt={calm.vision.work.alt} />
            <div className={s.frame}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={vision.image.src}
                alt={vision.image.alt}
                width={vision.image.width}
                height={vision.image.height}
              />
              {/* The title again, light, only where it crosses the picture. */}
              <span className={s.titleOn} aria-hidden>
                {vision.title.join(' ')}
              </span>
            </div>
            {SHOW_CREDIT && <figcaption className={s.credit}>{vision.image.credit}</figcaption>}
          </figure>
          <p className={s.when}>{calm.vision.when}</p>
        </div>

        <div className={s.copy}>
          <h3 className={s.kicker}>{vision.kicker}</h3>
          <blockquote className={s.quote}>
            <p className={s.quoteText}>{vision.quote}</p>
          </blockquote>
          <CalmButton href={vision.cta.href} label={vision.cta.label} />
        </div>
      </div>
    </section>
  )
}
