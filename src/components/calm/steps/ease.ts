/**
 * The calm version's only easing curves (the user's motion system, 17 Dec 2026). No overshoot or bounce anywhere:
 * a fast start and a long, soft settle. Each comes as a function (for the step engine and GSAP) and as the same
 * cubic-bezier for CSS (CalmDeck.module.css carries them as --EJ, --EP, …).
 */
export type Ease = (t: number) => number

/** A CSS cubic-bezier as a function of progress (0..1), solved for x the way browsers do. */
export function bezier(x1: number, y1: number, x2: number, y2: number): Ease {
  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx
  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t
  const sy = (t: number) => ((ay * t + by) * t + cy) * t
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx
  const solve = (x: number) => {
    let t = x
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x
      if (Math.abs(e) < 1e-6) return t
      const d = dx(t)
      if (Math.abs(d) < 1e-6) break
      t -= e / d
    }
    let lo = 0
    let hi = 1
    t = x
    while (hi - lo > 1e-7) {
      const v = sx(t)
      if (Math.abs(v - x) < 1e-6) return t
      if (x > v) lo = t
      else hi = t
      t = (lo + hi) / 2
    }
    return t
  }
  return (x) => (x <= 0 ? 0 : x >= 1 ? 1 : sy(solve(x)))
}

/** Main object / hero element moves: fast start, very long settle. */
export const EJ = bezier(0.3, 0, 0.05, 1)
/** Panel slides (vertical or horizontal) and layer fades. */
export const EP = bezier(0.3, 0, 0.15, 1)
/** Opacity. */
export const EF = bezier(0.25, 0.1, 0.25, 1)
/** Delayed drop / slow sink: holds, then moves. */
export const EY = bezier(0.5, 0, 0.1, 1)
/** First-load intro rise. */
export const EI = bezier(0.5, 0, 0, 1)
/** Headline / button rise-in. */
export const ER = bezier(0.22, 1, 0.36, 1)
/** CSS ease-out, for the fades of words that stay in place and the nav. */
export const EO = bezier(0, 0, 0.58, 1)
