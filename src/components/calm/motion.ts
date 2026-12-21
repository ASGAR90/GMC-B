/**
 * The calm version's two motion systems, switchable (the user, 17 Dec 2026):
 *
 *   v1: the page scrolls (Lenis + ScrollTrigger). Sections pin, scrub and reveal with the scroll, as built up to
 *       16 Dec 2026. Every section of /calm has it.
 *   v2: the stepped system from the user's motion spec (17 Dec 2026): the page never scrolls; each gesture plays
 *       one time-based transition between full-screen states (CalmDeck, steps/). Sections take it where it fits;
 *       the ones not converted yet keep v1 and are only shown in v1 for now.
 *
 * MOTION is the default; `/calm?motion=v1` or `?motion=v2` overrides it for one visit.
 */
/**
 * From the districts to Gelephu, at a glance (user, 21 Dec 2026): 'scroll' = the districts scroll away as a page
 * does, and at a glance comes up under them, its title, pictures and words rising in as in the other sections;
 * 'dissolve' = the districts fade to white over one more held screen while the numbers rise over them (before).
 */
export const DISTRICTS_HANDOFF = 'scroll' as 'scroll' | 'dissolve'

export type Motion = 'v1' | 'v2'

export const MOTION: Motion = 'v1'

export function motionFrom(param: string | string[] | undefined): Motion {
  const v = Array.isArray(param) ? param[0] : param
  return v === 'v1' || v === 'v2' ? v : MOTION
}
