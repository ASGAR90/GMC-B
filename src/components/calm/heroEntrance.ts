import { gsap, SplitText } from '@/lib/gsap'

/**
 * The hero's entrance, for the other sections (user, 21 Dec 2026: "the same transition of text as hero, and the
 * cards for the images"). Three parts, with the hero's own numbers (CalmHero.tsx):
 *   letters: a title comes in letter by letter, each rising out of its word;
 *   the band: a picture opens from 41% down and 10px in to its whole frame;
 *   small parts (labels, lines, buttons): a short rise and a fade.
 */
export const FROM_LETTER = { yPercent: 105 }
export const RISE = { yPercent: 0, duration: 0.68, ease: 'power2.out', stagger: 0.026 }

export const BAND = { clipPath: 'inset(41% 10px 10px 10px)' }
export const OPEN = { clipPath: 'inset(0% 0px 0px 0px)', ease: 'power1.inOut' }

export const FROM_SMALL = { y: 14, autoAlpha: 0 }
export const SMALL = { y: 0, autoAlpha: 1, duration: 0.75, ease: 'sine.out' }

/** The same for a part that rests at its own opacity (its CSS), so it is not left fully strong. */
export const smallTo = (opacity: number) => ({ y: 0, opacity, duration: SMALL.duration, ease: SMALL.ease })

/** Splits a title into letters, each word its own mask. The lines of a title keep the space between them when it is
 *  read out ("At a glance", not "At aglance"). */
export function letters(el: Element | undefined | null): Element[] {
  if (!el) return []
  const read = (el.children.length ? [...el.children] : [el])
    .map((part) => part.textContent?.trim())
    .filter(Boolean)
    .join(' ')
  const split = SplitText.create(el, { type: 'words,chars', mask: 'words' })
  el.setAttribute('aria-label', read)
  // room for the tails (y, g, p) and the italics' lean, which reach a little out of tight lines
  gsap.set(split.masks, { overflowClipMargin: '0.2em' })
  return split.chars
}
