import { gsap } from '@/lib/gsap'

/**
 * Turns the nav or the line mark dark while a light section is under it. Several light sections can sit next
 * to each other, so each key keeps a count: it is dark while any of them is under it, whatever order their
 * triggers fire in.
 */
type Key = 'calmNav' | 'calmMark'
const active: Record<Key, number> = { calmNav: 0, calmMark: 0 }
/** Set by a section that decides the tone itself while it is under the nav (the sideways strip, whose panels
 *  change from light to dark as they pass); null hands it back to the counts. */
const override: Record<Key, 'dark' | 'light' | null> = { calmNav: null, calmMark: null }

function apply(key: Key) {
  const html = document.documentElement
  const tone = override[key] ?? (active[key] > 0 ? 'dark' : 'light')
  if (tone === 'dark') html.dataset[key] = 'dark'
  else delete html.dataset[key]
}

export function setTone(key: Key, tone: 'dark' | 'light' | null) {
  if (override[key] === tone) return
  override[key] = tone
  apply(key)
}

export function darkWhile(
  trigger: Element | null,
  key: Key,
  start: string | (() => string),
  end: string | (() => string),
) {
  return gsap.timeline({
    scrollTrigger: {
      trigger,
      start,
      end,
      onToggle: (self) => {
        active[key] = Math.max(0, active[key] + (self.isActive ? 1 : -1))
        apply(key)
      },
      onKill: (self) => {
        if (!self.isActive) return
        active[key] = Math.max(0, active[key] - 1)
        apply(key)
      },
    },
  })
}
