'use client'

import { useLenis } from 'lenis/react'
import { useEffect, useRef } from 'react'

import { calmIntroFilm, hero } from '@/content/home'
import { gsap } from '@/lib/gsap'
import type { Outline } from '@/lib/outline'
import { polyline } from '@/lib/pathPoints'
import { useExperience } from '@/lib/store'

import { pageReady } from '../intro/pageReady'
import s from './CalmIntro.module.css'
import { landing } from './introLanding'
import type { Motion } from './motion'
import { holdTopo } from './topoGround'

/**
 * The calm version's preloader, after the user's reference recording (21 Dec 2026), on the hero's own ground (white,
 * the topo pattern at the same place and strength):
 *   1. letter by letter, each rising out of its line, the words come in as one line: "The rivers, the chortens,
 *      the people, the city";
 *   2. the commas go, the words part and each flies to its own corner of the screen while the hero's film opens in
 *      the middle, cut to the shape of GMC's map (the user, 21 Dec 2026);
 *   3. the film grows a little while the page loads; once it is ready it grows into exactly the place the hero's film
 *      has, the map opening out into the rectangle on the way (motion v1: the band 41% down, 10px in; v2: the whole screen), the last words leave,
 *   4. and the loader fades away over the identical hero, which does not rise in after it (introLanding).
 */

/** The hero's film band (CalmHero.module.css `.band`, motion v1): its clip, inset(41% 10px 10px 10px). */
const BAND = { top: 0.41, side: 10, bottom: 10 }
/** The film's first height, and the height it creeps to while the page loads, as parts of the screen's (its width
 *  follows the map's). */
const SMALL = 0.21
const WAITING = 0.25
/** How many points the map's shape is drawn with: the same number on its way to the rectangle, so it can morph. */
const POINTS = 180
/** The four corners, in the words' order (top left, top right, bottom left, bottom right), and the words' distance
 *  from the screen's edges there. */
const CORNERS = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
] as const
const EDGE = 20
/** The letters' rise: each takes RISE, the next starts STAGGER later. */
const RISE = 0.68
const STAGGER = 0.026

type Rect = { x: number; y: number; w: number; h: number }
/** The map's outline as POINTS evenly spaced points, each [x, y] as parts (0..1) of the outline's box, and the
 *  box's width over its height. */
function mapShape(d: string) {
  const { pts, cum, total } = polyline(d)
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const out: [number, number][] = []
  let k = 1
  for (let n = 0; n < POINTS; n++) {
    const at = (n / POINTS) * total
    while (k < pts.length - 1 && cum[k]! < at) k++
    const [ax, ay] = pts[k - 1]!
    const [bx, by] = pts[k]!
    const f = (at - cum[k - 1]!) / (cum[k]! - cum[k - 1]! || 1)
    out.push([(ax + (bx - ax) * f - x0) / (x1 - x0), (ay + (by - ay) * f - y0) / (y1 - y0)])
  }
  return { points: out, aspect: (x1 - x0) / (y1 - y0) }
}

/** Each map point pushed out from the middle to a circle around the whole box: the shape the map morphs into, which
 *  covers the box (whose own edges cut it to the rectangle). */
const opened = (points: [number, number][]) =>
  points.map(([x, y]) => {
    const a = Math.atan2(y - 0.5, x - 0.5)
    return [0.5 + 0.75 * Math.cos(a), 0.5 + 0.75 * Math.sin(a)] as [number, number]
  })

const mix = (a: Rect, b: Rect, t: number): Rect => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  w: a.w + (b.w - a.w) * t,
  h: a.h + (b.h - a.h) * t,
})

export function CalmIntro({ motion = 'v1', outline }: { motion?: Motion; outline: Outline }) {
  const root = useRef<HTMLDivElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)
  const words = useRef<HTMLParagraphElement>(null)
  const film = useRef<HTMLDivElement>(null)
  const lenis = useLenis()
  const phase = useExperience((st) => st.intro)

  // Hold the page still until the hero is there.
  useEffect(() => {
    if (!lenis) return
    if (phase === 'done') lenis.start()
    else lenis.stop()
  }, [lenis, phase])

  useEffect(() => holdTopo(topo.current), [])

  useEffect(() => {
    const el = root.current
    const line = words.current
    const box = film.current
    const media = box?.firstElementChild as HTMLElement | null
    if (!el || !line || !box || !media) return
    const { setIntro, intro } = useExperience.getState()
    if (intro === 'done') {
      document.querySelector<HTMLVideoElement>('#top video')?.play().catch(() => undefined)
      return
    }
    landing.film = true
    setIntro('loading')

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const parts = Array.from(line.children) as HTMLElement[]
    const letters = Array.from(line.querySelectorAll(`.${s.char}`))
    const commas = parts.map((p) => p.querySelector(`.${s.comma}`)).filter(Boolean)

    // Where the film ends: the hero's film, measured on the hero itself (its sticky screen).
    const target = (): Rect => {
      const W = window.innerWidth
      const H = Math.max(window.innerHeight, 480)
      if (motion === 'v2') return { x: 0, y: 0, w: W, h: H }
      return { x: BAND.side, y: H * BAND.top, w: W - BAND.side * 2, h: H * (1 - BAND.top) - BAND.bottom }
    }
    // While small, the film is cut to the map's shape in the middle, the whole frame scaled to cover it; landed
    // (`grow` 1), it is the hero's frame, cut to the hero's place: the picture under the cut moves to the whole screen
    // while the cut moves to the target and the map opens out to it.
    const map = mapShape(outline.boundary)
    const open = opened(map.points)
    const st = { size: 0, grow: 0 }
    const place = () => {
      const W = window.innerWidth
      const H = Math.max(window.innerHeight, 480)
      // on a phone the map keeps clear of the screen's sides, however far it has grown
      const h = Math.min(H, (W - EDGE * 2) / map.aspect / WAITING) * st.size
      const w = h * map.aspect
      const small = { w, h, x: (W - w) / 2, y: (H - h) / 2 }
      // the whole frame, covering the map's box
      const fit = Math.max(w / W, h / H)
      const frame = { w: W * fit, h: H * fit, x: (W - W * fit) / 2, y: (H - H * fit) / 2 }
      const cut = mix(small, target(), st.grow)
      const pic = mix(frame, { x: 0, y: 0, w: W, h: H }, st.grow)
      Object.assign(box.style, {
        left: `${cut.x}px`,
        top: `${cut.y}px`,
        width: `${cut.w}px`,
        height: `${cut.h}px`,
      })
      Object.assign(media.style, {
        left: `${pic.x - cut.x}px`,
        top: `${pic.y - cut.y}px`,
        width: `${pic.w}px`,
        height: `${pic.h}px`,
      })
      // the map opens out over the first part of the growth
      const o = Math.min(1, st.grow / 0.6)
      const e = o * o * (3 - 2 * o)
      box.style.clipPath =
        st.grow >= 1
          ? 'none'
          : `polygon(${map.points
              .map(([x, y], n) => {
                const [ox, oy] = open[n]!
                return `${((x + (ox - x) * e) * 100).toFixed(2)}% ${((y + (oy - y) * e) * 100).toFixed(2)}%`
              })
              .join(',')})`
    }
    place()
    window.addEventListener('resize', place)

    const video = media instanceof HTMLVideoElement ? media : null
    if (video) {
      video.muted = true
      video.play().catch(() => undefined)
    }

    // The loader fades away over the identical hero; its film first takes up the loader's place in the film.
    const leave = () => {
      const heroVideo = document.querySelector<HTMLVideoElement>('#top video')
      if (video && heroVideo && Number.isFinite(video.currentTime)) {
        heroVideo.currentTime = video.currentTime
        heroVideo.play().catch(() => undefined)
      }
      setIntro('reveal')
      gsap.to(el, {
        autoAlpha: 0,
        duration: reduced ? 0.4 : 0.75,
        ease: 'sine.inOut',
        onComplete: () => {
          el.style.display = 'none'
          video?.pause()
          setIntro('done')
        },
      })
    }

    let alive = true
    const ready = pageReady()

    if (reduced) {
      st.size = SMALL
      st.grow = 1
      place()
      ready.then(() => alive && setTimeout(leave, 400))
      return () => {
        alive = false
        window.removeEventListener('resize', place)
      }
    }

    // The pace (user, 21 Dec 2026): calm but not slow, the middle between the first cut and a slower one; soft
    // eases (sine), and each move begins before the last has quite settled, so nothing starts or stops sharply.
    const tl = gsap.timeline({ delay: 0.35 })
    // 1. letter by letter (commas too), each rises out of its line
    // (y: 0 clears the CSS start offset, so only GSAP's yPercent moves them)
    // on a phone the words stand in two lines of two (CSS), so they part to their own side instead of along the line
    const twoLines = parts[0]!.offsetTop !== parts.at(-1)!.offsetTop
    const spread = (i: number) => (twoLines ? (CORNERS[i]![0] ? 8 : -8) : (i - (parts.length - 1) / 2) * 16)
    tl.fromTo(
      letters,
      { y: 0, yPercent: 105 },
      { yPercent: 0, duration: RISE, ease: 'power2.out', stagger: STAGGER },
    )
      // 2. a breath, then the commas fade and the words part
      .to(commas, { autoAlpha: 0, duration: 0.3, ease: 'sine.inOut' }, '+=0.6')
      .to(parts, { x: spread, duration: 0.5, ease: 'sine.inOut' }, '<')
      // and each drifts to its corner as the map opens in the middle
      .to(
        parts,
        {
          x: (i, p: HTMLElement) => {
            const r = p.getBoundingClientRect()
            // the faded comma still takes its room: the last letter goes to the edge, not the comma
            const comma = p.querySelector(`.${s.comma}`)?.getBoundingClientRect().width ?? 0
            const to = CORNERS[i]![0] ? window.innerWidth - EDGE - r.width + comma : EDGE
            return to - r.left + spread(i)
          },
          y: (i, p: HTMLElement) => {
            const r = p.getBoundingClientRect()
            const to = CORNERS[i]![1] ? window.innerHeight - EDGE - r.height : EDGE
            return to - r.top
          },
          duration: 1.1,
          ease: 'sine.inOut',
          stagger: 0.05,
        },
        '-=0.1',
      )
      .to(st, { size: SMALL, duration: 0.9, ease: 'sine.out', onUpdate: place }, '<0.35')
      .addLabel('opened')
      // 3. while the page loads, the map grows a little
      .to(st, { size: WAITING, duration: 6, ease: 'sine.out', onUpdate: place })

    // 4. it grows into the hero's place, opening out from the map, as the corner words fade
    const land = () => {
      if (!alive) return
      tl.kill()
      gsap
        .timeline({ onComplete: leave })
        .to(parts, { autoAlpha: 0, duration: 0.7, ease: 'sine.inOut' }, 0)
        .to(st, { grow: 1, duration: 1.55, ease: 'power2.inOut', onUpdate: place }, 0.05)
    }
    // Land once the page is ready, but never before the map has opened and been seen a moment.
    Promise.all([ready, new Promise((r) => tl.call(r, undefined, 'opened+=0.5'))]).then(land)

    return () => {
      alive = false
      tl.kill()
      window.removeEventListener('resize', place)
      gsap.killTweensOf([el, parts, st])
    }
  }, [motion, outline])

  const media = hero.media
  return (
    <div ref={root} className={s.intro} aria-hidden={phase === 'done'} role="status" aria-label="Loading">
      <canvas ref={topo} className={s.topo} aria-hidden />
      <p ref={words} className={s.words} aria-hidden>
        {calmIntroFilm.words.map((w, i) => (
          <span key={w} className={s.part}>
            <span className={s.mask}>
              {Array.from(w).map((c, j) => (
                <span key={j} className={s.char}>
                  {c === ' ' ? '\u00a0' : c}
                </span>
              ))}
              {i < calmIntroFilm.words.length - 1 && <span className={`${s.char} ${s.comma}`}>,</span>}
            </span>
          </span>
        ))}
      </p>
      <div ref={film} className={s.film} aria-hidden>
        {media?.type === 'video' ? (
          <video src={media.src} poster={media.poster} muted loop playsInline preload="auto" data-intro-wait />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={media?.src} alt="" />
        )}
      </div>
    </div>
  )
}
