/**
 * What the fixed header sits on: glass over pictures and video, the solid cream bar over solid colour.
 *
 * Sections say what they show behind the header with a data-nav attribute: "glass" (a picture or video)
 * or "solid" (a flat colour). Sections that change as you scroll (the hero once it has flown away, About
 * and the sectors block as they dissolve onto a picture, the Explore half as it takes over) update it;
 * an empty value means "don't count me". On every scroll the section under the header's middle line wins
 * (a nested element over its section; otherwise the higher z-index, then the later one in the page), and
 * the result goes on html[data-nav] for the header's CSS. Nothing under the line: solid.
 */

type Surface = 'glass' | 'solid'

const zOf = (el: HTMLElement) => {
  const host = el.closest<HTMLElement>('section, footer') ?? el
  const z = parseInt(getComputedStyle(host).zIndex, 10)
  return Number.isNaN(z) ? 0 : z
}

/** Does `a` sit over `b` at the header line? */
const over = (a: HTMLElement, b: HTMLElement) => {
  if (b.contains(a)) return true
  if (a.contains(b)) return false
  const za = zOf(a)
  const zb = zOf(b)
  if (za !== zb) return za > zb
  return Boolean(b.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING)
}

export function watchHeaderSurface(header: HTMLElement) {
  const root = document.documentElement
  let raf = 0

  const check = () => {
    raf = 0
    const line = Math.min(40, header.offsetHeight / 2)
    let best: HTMLElement | null = null
    // inside <body> only: <html> carries the result in the same attribute
    for (const el of document.body.querySelectorAll<HTMLElement>('[data-nav]')) {
      const v = el.dataset.nav
      if (v !== 'glass' && v !== 'solid') continue
      const r = el.getBoundingClientRect()
      if (r.height === 0 || r.top > line || r.bottom <= line) continue
      if (!best || over(el, best)) best = el
    }
    const surface: Surface = best?.dataset.nav === 'glass' ? 'glass' : 'solid'
    if (root.dataset.nav !== surface) root.dataset.nav = surface
  }
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(check)
  }

  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  const mo = new MutationObserver(schedule)
  mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-nav'] })
  check()

  return () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    mo.disconnect()
  }
}

/** Sets an element's data-nav only when it changes (so per-frame callers don't churn the observer). */
export function setNav(el: HTMLElement | null | undefined, value: Surface | '') {
  if (el && el.dataset.nav !== value) el.dataset.nav = value
}
