import { damp } from 'maath/easing'

import { gsap } from '@/lib/gsap'

/**
 * The growing reveal of "GMC City now" (user, 21 Dec 2026, after a recording): a picture starts small and grows into its
 * place as it is scrolled in. Both numbers were measured on the recording.
 */
/** How small it starts. */
export const SEED = 0.13
/** How softly it follows the scroll, in seconds. Raise it for a longer glide. */
export const SOFT = 0.36

/**
 * The scroll only says how far to go (`to`, 0 to 1); `apply` is called on the way there, with a soft start and a soft
 * landing, so the steps of a wheel or a quick flick never show.
 */
export function glide(apply: (p: number) => void, soft = SOFT) {
  const at = { p: 0 }
  let aim = 0
  const tick = (_: number, ms: number) => {
    if (at.p === aim) return
    damp(at, 'p', aim, soft, Math.min(ms, 50) / 1000)
    if (Math.abs(at.p - aim) < 0.0005) at.p = aim
    apply(at.p)
  }
  apply(0)
  gsap.ticker.add(tick)
  return {
    to: (p: number) => {
      aim = p
    },
    stop: () => gsap.ticker.remove(tick),
  }
}
