import { Channel } from './channel'
import { EP } from './ease'
import { setTone } from '../tone'

/**
 * The calm version's stepped page (the user's motion system, 17 Dec 2026). The page never scrolls: every section
 * is a full-screen layer, and each gesture plays one complete, time-based transition to the next or previous
 * state. A section with several states inside it (a sideways strip, a card that grows, a map that stops at each
 * district) registers a control and moves itself between them; the deck moves between sections.
 *
 * Between sections: the incoming layer slides in over the one before (650 ms, EP) from below, or from the side
 * on a sideways track, while the outgoing one fades and grows 6% (700 ms, EP). Going back plays the same in
 * reverse. The incoming section's content gets the class `on` once the motion has settled (550 ms forward,
 * 350 ms back, unless its control says otherwise); back on the first section every `on` is taken off at once,
 * so the reveals play again on the next pass.
 */

export type Dir = 1 | -1

/** What a section can tell the deck about itself. */
export type LayerControl = {
  /** States inside the section (default 1). */
  count?: number
  /** Moves the section to its inner state k (0-based). `instant`: no motion. */
  go?: (k: number, dir: Dir, instant: boolean) => void
  /** Delay before `on` when the section arrives: [forward, back] in ms. */
  onDelay?: [number, number]
  /** The layout changed: put everything back in place for the current state. */
  resize?: () => void
}

export type StepDetail = {
  state: number
  layer: string
  index: number
  k: number
  dir: Dir
  instant: boolean
}

/** Announced on window at the start of every step (and once when the deck starts, with dir 1). */
export const STEP_EVENT = 'calm:step'

type Layer = {
  el: HTMLElement
  id: string
  axis: 'x' | 'y'
  /** Sideways layers come from the right (1) or the left (-1). */
  side: 1 | -1
  /** The ground under the nav: light (nav turns dark) or dark. */
  tone: 'light' | 'dark'
  /** 0 = off screen (below or to the side), 1 = in place. */
  enter: Channel
  /** 1 = shown, 0 = faded out (and grown 6%) under the next one. */
  presence: Channel
}

const controls = new WeakMap<HTMLElement, LayerControl>()
let live: Deck | null = null

/** A section registers what it can do (see LayerControl). Returns the unregister. */
export function control(el: HTMLElement, c: LayerControl) {
  controls.set(el, c)
  live?.refresh()
  return () => {
    if (controls.get(el) === c) controls.delete(el)
    live?.refresh()
  }
}

/** Listens for steps (see STEP_EVENT). Returns the unsubscribe. */
export function onStep(fn: (d: StepDetail) => void) {
  const h = (e: Event) => fn((e as CustomEvent<StepDetail>).detail)
  window.addEventListener(STEP_EVENT, h)
  return () => window.removeEventListener(STEP_EVENT, h)
}

/** The current step, for a section that mounts after the deck has started. */
export function currentStep(): StepDetail | null {
  return live?.detail() ?? null
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Wheel: a new push after this long, or much harder than the last event, is a fresh gesture. */
const FRESH_MS = 160
/** Wheel distance (px) that makes a step. */
const WHEEL_STEP = 24
/** Swipe distance (px) that makes a step. */
const SWIPE_STEP = 40
/** After a step, input is ignored (not queued) for this long, so no section is ever skipped. */
const LOCK_MS = 1000

export class Deck {
  private layers: Layer[] = []
  private states: { layer: number; k: number }[] = []
  state = 0
  private raf = 0
  private lockUntil = 0
  private onTimer: ReturnType<typeof setTimeout> | undefined
  private tone: 'light' | 'dark' | null = null
  private dirty = true
  private off: (() => void)[] = []

  constructor(
    private root: HTMLElement,
    /** Input is ignored while this says no (the loader is still up). */
    private canInput: () => boolean = () => true,
  ) {
    this.layers = Array.from(root.querySelectorAll<HTMLElement>(':scope > [data-layer]')).map((el, i) => ({
      el,
      id: el.id || `layer-${i}`,
      axis: el.dataset.axis === 'x' ? 'x' : 'y',
      side: el.dataset.from === 'left' ? -1 : 1,
      tone: el.dataset.tone === 'light' ? 'light' : 'dark',
      enter: new Channel(i === 0 ? 1 : 0),
      presence: new Channel(1),
    }))
    this.layers.forEach((l, i) => (l.el.style.zIndex = String(i + 1)))
    this.refresh()
    this.listen()
    this.raf = requestAnimationFrame(this.frame)
    this.emit(1, true)
  }

  /** Rebuilds the list of states from the sections' counts, keeping the current section. */
  refresh() {
    const at = this.states[this.state]
    this.states = []
    this.layers.forEach((l, i) => {
      const n = Math.max(1, controls.get(l.el)?.count ?? 1)
      for (let k = 0; k < n; k++) this.states.push({ layer: i, k })
    })
    if (at) {
      const found = this.states.findIndex((s) => s.layer === at.layer && s.k === at.k)
      this.state = found >= 0 ? found : this.states.findIndex((s) => s.layer === at.layer)
    }
    this.state = Math.max(0, Math.min(this.state, this.states.length - 1))
  }

  get count() {
    return this.states.length
  }

  detail(dir: Dir = 1, instant = true): StepDetail {
    const s = this.states[this.state]!
    return { state: this.state, layer: this.layers[s.layer]!.id, index: s.layer, k: s.k, dir, instant }
  }

  /** Goes to state n with the transition (or at once). */
  go(n: number, instant = false) {
    n = Math.max(0, Math.min(Math.round(n), this.states.length - 1))
    if (n === this.state) return
    instant ||= reduced()
    const dir: Dir = n > this.state ? 1 : -1
    const a = this.states[this.state]!
    const b = this.states[n]!
    this.state = n
    const now = performance.now()

    if (a.layer === b.layer) {
      // A step inside one section: the section moves itself.
      controls.get(this.layers[b.layer]!.el)?.go?.(b.k, dir, instant)
      this.emit(dir, instant)
      return
    }

    const A = this.layers[a.layer]!
    const B = this.layers[b.layer]!
    const ctl = controls.get(B.el)
    // The incoming section takes its inner state before it shows (its last one when coming back).
    ctl?.go?.(b.k, dir, true)
    // Sections jumped over take their places at once: passed ones faded under, later ones off screen.
    const lo = Math.min(a.layer, b.layer)
    const hi = Math.max(a.layer, b.layer)
    for (let i = lo + 1; i < hi; i++) this.place(this.layers[i]!, i < b.layer ? 'passed' : 'ahead')

    if (instant) {
      this.place(A, dir > 0 ? 'passed' : 'ahead')
      this.place(B, 'current')
    } else if (dir > 0) {
      // Forward: the next one slides in over this one, which fades and grows 6% as it goes.
      B.enter.play({ to: 1, dur: 650, ease: EP }, now)
      if (B.presence.v !== 1) B.presence.play({ to: 1, dur: 700, ease: EP }, now)
      A.presence.play({ to: 0, dur: 700, ease: EP }, now)
    } else {
      // Back: the same in reverse.
      A.enter.play({ to: 0, dur: 650, ease: EP }, now)
      if (B.enter.v !== 1) B.enter.play({ to: 1, dur: 650, ease: EP }, now)
      B.presence.play({ to: 1, dur: 700, ease: EP }, now)
    }

    // Content: `on` once the motion has settled; back on the first section, every `on` comes off at once.
    clearTimeout(this.onTimer)
    if (n === 0) this.layers.forEach((l) => l.el.classList.remove('on'))
    const [fwd, back] = ctl?.onDelay ?? [550, 350]
    const delay = instant ? 0 : dir > 0 ? fwd : back
    if (delay === 0) B.el.classList.add('on')
    else this.onTimer = setTimeout(() => B.el.classList.add('on'), delay)

    this.dirty = true
    this.emit(dir, instant)
  }

  step(dir: Dir) {
    this.go(this.state + dir)
  }

  /** Puts a section in place with no motion. */
  private place(l: Layer, where: 'passed' | 'current' | 'ahead') {
    l.enter.snap(where === 'ahead' ? 0 : 1)
    l.presence.snap(where === 'passed' ? 0 : 1)
    this.dirty = true
  }

  /** On resize: everything snaps to the current state, and the sections lay themselves out again. */
  private resize = () => {
    const cur = this.states[this.state]!.layer
    this.layers.forEach((l, i) => this.place(l, i < cur ? 'passed' : i === cur ? 'current' : 'ahead'))
    this.layers.forEach((l) => controls.get(l.el)?.resize?.())
  }

  private emit(dir: Dir, instant: boolean) {
    window.dispatchEvent(new CustomEvent<StepDetail>(STEP_EVENT, { detail: this.detail(dir, instant) }))
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame)
    for (const l of this.layers) {
      const moved = l.enter.tick(now)
      const faded = l.presence.tick(now)
      if (moved || faded || this.dirty) this.paint(l)
    }
    this.dirty = false
    this.updateTone()
  }

  private paint(l: Layer) {
    const e = l.enter.v
    const p = l.presence.v
    const off = (1 - e) * 100
    const move = l.axis === 'x' ? `translate3d(${off * l.side}%,0,0)` : `translate3d(0,${off}%,0)`
    const grow = p < 1 ? ` scale(${1 + (1 - p) * 0.06})` : ''
    l.el.style.transform = off === 0 && !grow ? '' : move + grow
    l.el.style.opacity = p < 1 ? String(p) : ''
    l.el.style.visibility = e <= 0.0005 || p <= 0.0005 ? 'hidden' : ''
  }

  /** The nav takes the tone of the section that covers more than 96% of the screen. */
  private updateTone() {
    let cover = 0
    for (let i = this.layers.length - 1; i >= 0; i--) {
      const l = this.layers[i]!
      if (l.enter.v <= 0.0005 || l.presence.v <= 0.0005) continue
      if (l.enter.v - cover > 0.96) {
        if (l.tone !== this.tone) {
          this.tone = l.tone
          setTone('calmNav', l.tone === 'light' ? 'dark' : 'light')
        }
        return
      }
      cover = Math.max(cover, l.enter.v)
    }
  }

  private axisNow() {
    return this.layers[this.states[this.state]!.layer]!.axis
  }

  /** Input steps once, then ignores everything for LOCK_MS. */
  private input(dir: Dir) {
    const now = performance.now()
    if (now < this.lockUntil || !this.canInput()) return false
    const before = this.state
    this.step(dir)
    if (this.state !== before) this.lockUntil = now + LOCK_MS
    return true
  }

  private listen() {
    const on = <K extends keyof WindowEventMap>(
      type: K,
      fn: (e: WindowEventMap[K]) => void,
      opts?: AddEventListenerOptions,
    ) => {
      window.addEventListener(type, fn, opts)
      this.off.push(() => window.removeEventListener(type, fn, opts))
    }

    // Wheel: one gesture, one step. A trackpad keeps sending events long after the push (inertia), so after a
    // step the rest of that gesture is ignored; a new push (a pause, or a sudden harder event) starts over.
    let last = 0
    let prev = 0
    let sum = 0
    let spent = false
    on(
      'wheel',
      (e) => {
        e.preventDefault()
        const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1
        const d = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * scale
        const now = performance.now()
        if (now - last > FRESH_MS || Math.abs(d) > 1.6 * Math.abs(prev) + 4) {
          sum = 0
          spent = false
        }
        last = now
        prev = d
        if (spent || now < this.lockUntil) return
        sum += d
        if (Math.abs(sum) > WHEEL_STEP) {
          spent = true
          sum = 0
          this.input(d > 0 ? 1 : -1)
        }
      },
      { passive: false },
    )

    // Touch: the page never pans; a swipe longer than SWIPE_STEP steps, along the current section's axis.
    let sx = 0
    let sy = 0
    let tracking = false
    on(
      'touchstart',
      (e) => {
        tracking = e.touches.length === 1
        sx = e.touches[0]?.clientX ?? 0
        sy = e.touches[0]?.clientY ?? 0
      },
      { passive: true },
    )
    on(
      'touchmove',
      (e) => {
        if (e.touches.length === 1 && e.cancelable) e.preventDefault()
      },
      { passive: false },
    )
    on('touchend', (e) => {
      if (!tracking) return
      tracking = false
      const t = e.changedTouches[0]
      if (!t) return
      const d = this.axisNow() === 'x' ? t.clientX - sx : t.clientY - sy
      if (Math.abs(d) > SWIPE_STEP) this.input(d < 0 ? 1 : -1)
    })

    // Keys: down / page down / space forward, up / page up back, left / right on sideways tracks, home / end.
    on('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return
      const t = e.target instanceof Element ? e.target : null
      if (t?.closest('input, textarea, select, [contenteditable="true"]')) return
      const sideways = this.axisNow() === 'x'
      let dir: Dir | 0 = 0
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) dir = 1
      else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) dir = -1
      else if (sideways && e.key === 'ArrowRight') dir = 1
      else if (sideways && e.key === 'ArrowLeft') dir = -1
      if (e.key === ' ' && t?.closest('button, a, summary')) return
      if (dir) {
        e.preventDefault()
        this.input(dir)
        return
      }
      if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault()
        const now = performance.now()
        if (now < this.lockUntil || !this.canInput()) return
        const before = this.state
        this.go(e.key === 'Home' ? 0 : this.states.length - 1)
        if (this.state !== before) this.lockUntil = now + LOCK_MS
      }
    })

    // Links to a section jump straight to it, with the same transition.
    on('click', (e) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null
      const id = a?.getAttribute('href')?.slice(1)
      if (!a || !id || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return
      const target = document.getElementById(id)
      const layer = target?.closest<HTMLElement>('[data-layer]')
      const i = layer ? this.layers.findIndex((l) => l.el === layer) : -1
      if (i < 0) return
      e.preventDefault()
      const n = this.states.findIndex((s) => s.layer === i)
      if (n >= 0) this.go(n)
    })

    let t: ReturnType<typeof setTimeout>
    on('resize', () => {
      clearTimeout(t)
      t = setTimeout(this.resize, 120)
    })
    this.off.push(() => clearTimeout(t))
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    clearTimeout(this.onTimer)
    this.off.forEach((f) => f())
    this.layers.forEach((l) => {
      l.el.style.transform = ''
      l.el.style.opacity = ''
      l.el.style.visibility = ''
      l.el.style.zIndex = ''
      l.el.classList.remove('on')
    })
    setTone('calmNav', null)
    if (live === this) live = null
  }
}

/** Starts the deck on a root whose children with `data-layer` are its sections. */
export function createDeck(root: HTMLElement, canInput?: () => boolean) {
  const deck = new Deck(root, canInput)
  live = deck
  return deck
}
