import { gsap } from '@/lib/gsap'

import s from './CalmWelcome.module.css'
import { cls } from './cls'

/**
 * The text transition of the statement (CalmWelcome), shared with the ink river's headline (CalmRivers) since
 * 20 Dec 2026: words slide in from the right with fading trails, a colour wave runs through the letters, and they
 * leave the way they came. One timeline over the whole section, scrubbed by the scroll; its units are screens.
 */
// The three colours of the wave: grey and red-orange from the recording's frames; it settles on the olive of
// the King's Vision. (#cfcdc9 → #a69f92, 17 Dec 2026: the words read clearly before the wave reaches them)
const GREY = '#a69f92'
const RED = '#ba2e06'
const INK = '#6b624f'

/** `leave`: when the words go. White above the scene (the section's own padding-top) is not counted as a screen.
 *  `color`: one colour for the wave to leave behind, in place of the red-orange and the olive after it.
 *  `enter: false`: the words are not slid in here; the section brings them in itself (CalmRivers). */
export function animateStatement(
  section: HTMLElement,
  { leave, color, enter = true }: { leave: number; color?: string; enter?: boolean },
) {
  const pieces = gsap.utils.toArray<HTMLElement>(section.querySelectorAll(cls(s.piece)))
  const inners = pieces.map((el) => el.firstElementChild as HTMLElement)
  const chars = gsap.utils.toArray<HTMLElement>(section.querySelectorAll(cls(s.ch)))
  gsap.set([...pieces, ...inners, ...chars], { clearProps: 'all' })

  // The statement's lines as laid out now (pieces grouped by where their middles sit).
  const rows: { items: HTMLElement[]; y: number }[] = []
  for (const el of pieces) {
    const r = el.getBoundingClientRect()
    const y = r.top + r.height / 2
    const row = rows.find((w) => Math.abs(w.y - y) < r.height * 0.5)
    if (row) row.items.push(el)
    else rows.push({ y, items: [el] })
  }
  // each line's words come from (and go back to) the right, the ones further along from further out
  const off = (i: number) => window.innerWidth * (0.05 + i * 0.035)
  const lead = () => parseFloat(getComputedStyle(section).paddingTop) || 0
  const screens = (section.offsetHeight - lead()) / window.innerHeight

  // Waiting off stage, pale, until the scroll brings them in (set here and not in the CSS, so the words can
  // never stay hidden if this does not run).
  if (enter) gsap.set(pieces, { autoAlpha: 0 })
  gsap.set(chars, { color: GREY })

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section,
      start: () => `top+=${lead()} bottom`,
      end: 'bottom bottom',
      scrub: 0.4,
      invalidateOnRefresh: true,
    },
  })

  // In (0.35 → 1 screen, while the section rises over the hero): line by line, the words slide in from
  // the right and gather, their trails fading as they settle. All in place as the section reaches the top.
  if (enter)
    rows.forEach(({ items }, k) => {
      tl.fromTo(
        items,
        { x: off, autoAlpha: 0, '--t': 1, '--d': 1 },
        { x: 0, autoAlpha: 1, '--t': 0, ease: 'power3.out', duration: 0.45, stagger: 0.03 },
        0.35 + k * 0.05,
      )
    })

  // Landed (1.05 → 2 screens): the colour wave, letter by letter in reading order: grey -> red-orange,
  // then the olive following half a wave behind.
  const each = 0.47 / (chars.length + 6)
  tl.fromTo(chars, { color: GREY }, { color: color ?? RED, duration: each * 6, stagger: each }, 1.05)
  if (!color) tl.to(chars, { color: INK, duration: each * 6, stagger: each, immediateRender: false }, 1.53)

  // Out (from `leave`, about 0.75 of a screen): the coming in backwards, from the bottom line up, each line's
  // words sliding back out to the right and fading, trails falling to the left.
  rows
    .slice()
    .reverse()
    .forEach(({ items }, k) => {
      tl.fromTo(
        items.map((el) => el.firstElementChild as HTMLElement),
        { x: 0, autoAlpha: 1, '--u': 0, '--e': -1 },
        {
          immediateRender: false,
          x: off,
          autoAlpha: 0,
          '--u': 1,
          ease: 'power2.in',
          duration: 0.33,
          stagger: { each: 0.03, from: 'end' },
        },
        leave + k * 0.14,
      )
    })
  // the timeline spans the whole section, so its units stay screens of scroll
  tl.set({}, {}, screens)
  return tl
}
