import type { Ease } from './ease'

/**
 * One leg of a channel's motion: where it goes, after how long, over how long (ms) and on which curve. A channel
 * of several axes (say [x, y, scale]) can give each axis its own duration and curve, which bends the move into
 * one continuous curved path instead of separate chained moves.
 */
export type Segment = {
  to: number | number[]
  delay?: number
  dur: number | number[]
  ease: Ease | Ease[]
}

const pick = <T>(v: T | T[], i: number): T => (Array.isArray(v) ? (v[i] ?? v[v.length - 1]!) : v)
const longest = (v: number | number[]) => (Array.isArray(v) ? Math.max(...v) : v)

/**
 * One animated value (or several axes of one), evaluated once per frame. A new target always starts from the
 * channel's live value, so an interrupted move carries on from where it is instead of jumping.
 */
export class Channel {
  /** The live value, one entry per axis. */
  readonly value: number[]
  private from: number[]
  private queue: Segment[] = []
  /** When the leg at the head of the queue started (ms). */
  private t0 = 0

  constructor(initial: number | number[]) {
    this.value = Array.isArray(initial) ? [...initial] : [initial]
    this.from = [...this.value]
  }

  /** The first axis: the value of a one-axis channel. */
  get v() {
    return this.value[0]!
  }

  get busy() {
    return this.queue.length > 0
  }

  /** Replaces whatever is queued with these legs, starting now from the live value. */
  play(legs: Segment | Segment[], now = performance.now()) {
    this.queue = Array.isArray(legs) ? [...legs] : [legs]
    this.from = [...this.value]
    this.t0 = now
  }

  /** Jumps to a value with no motion, dropping anything queued. */
  snap(to: number | number[]) {
    this.queue = []
    for (let i = 0; i < this.value.length; i++) this.value[i] = pick(to, i)
    this.from = [...this.value]
  }

  /** Moves the value to where it should be at `now`. Returns whether it changed. */
  tick(now: number): boolean {
    let changed = false
    while (this.queue.length) {
      const leg = this.queue[0]!
      const delay = leg.delay ?? 0
      let done = true
      for (let i = 0; i < this.value.length; i++) {
        const dur = pick(leg.dur, i)
        const elapsed = now - this.t0 - delay
        const p = dur > 0 ? Math.min(1, Math.max(0, elapsed / dur)) : elapsed >= 0 ? 1 : 0
        if (p < 1) done = false
        const from = this.from[i]!
        const v = from + (pick(leg.to, i) - from) * pick(leg.ease, i)(p)
        if (v !== this.value[i]) {
          this.value[i] = v
          changed = true
        }
      }
      if (!done) break
      // This leg has landed: the next one starts from here, at the moment this one ended.
      for (let i = 0; i < this.value.length; i++) this.value[i] = pick(leg.to, i)
      this.from = [...this.value]
      this.t0 += delay + longest(leg.dur)
      this.queue.shift()
    }
    return changed
  }
}
