'use client'

import { useLenis } from 'lenis/react'
import { type CSSProperties, type ReactNode, type UIEvent, useEffect, useRef } from 'react'

import { calm, invest } from '@/content/home'
import { gsap, ScrollTrigger, SplitText, useGSAP } from '@/lib/gsap'
import { LANDING } from '@/lib/motion'

import { drawTopo } from '../intro/topo'
import { CalmButton } from './CalmButton'
import { cls } from './cls'
import { BAND, FROM_LETTER, FROM_SMALL, letters, OPEN, RISE, SMALL, smallTo } from './heroEntrance'
import { DISTRICTS_HANDOFF } from './motion'
import s from './CalmInvest.module.css'
import c from './CalmSectors.module.css'
import { darkWhile, setTone } from './tone'
import { holdTopo } from './topoGround'
import { sectorPatterns } from './sectorPatterns'

/**
 * Gelephu, at a glance (all 21 Dec 2026 unless noted):
 *   'split'  · a split page after the user's reference: the title, two small photos, a line and a link on the white
 *              at the left; one photo the full height at the right with the figures set on it, no cards;
 *   'stats'  · the previous version's figures (components/invest/Invest.tsx), brought back: the still photo across
 *              the screen and four dark cards along its foot that come in one after another once landed; square
 *              cards and the calm type levels;
 *   'shapes' · one screen: one photo cut into shaped tiles, the title and the four figures inside them; it scrolls
 *              in and out like the other sections, with no second step;
 *   'pause' · two steps: the title among four scattered photos, then the title to the left and four bronze cards;
 *   'sheet' · the thin-ruled 4 × 2 grid after the user's first reference;
 *   'woven' · the 3 × 3 grid of bronze tiles and paper cards (17 Dec 2026).
 */
const GLANCE = 'split' as 'split' | 'stats' | 'shapes' | 'pause' | 'sheet' | 'woven'

/** The split page scrolls on into the sectors over the same held ground, with no fade (user, 21 Dec 2026). */
const SCROLLS_ON = GLANCE === 'split' && DISTRICTS_HANDOFF === 'scroll'

/** 'pause': how long each part is held, in screens of scroll: the title among the photos, the move to the cards,
 *  the cards held (LANDING.hold) and the fade as the sectors come (OUT, below). */
const PAUSE = { first: 0.5, move: 1 }

/**
 * The eight sectors: 'cards' = a row of tall cards after the user's reference, half words and half picture, every
 * second one turned over; the screen holds while all eight pass, then the page goes on (user, 21 Dec 2026).
 * 'strips' = eight strips side by side, one open at a time, the heading centred with its line (before).
 */
const SECTORS = 'cards' as 'cards' | 'strips'

/** Wide screens with motion: the sectors as opening strips, or as cards that pass sideways on scroll. */
const STRIPS = '(min-width: 1001px) and (prefers-reduced-motion: no-preference)'

function Arrow({ dir }: { dir: 'prev' | 'next' }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {dir === 'prev' ? <path d="M13 8H3m4-4L3 8l4 4" /> : <path d="M3 8h10M9 4l4 4-4 4" />}
    </svg>
  )
}

/**
 * The previous design's Invest section, brought to the calm version after the masterplan (17 Dec 2026). A copy
 * (components/invest/Invest.tsx stays as it is on the home page), with the calm changes:
 *   1 · Gelephu, at a glance: a full-width 3 × 3 woven grid (feedback by section 04, 17 Dec 2026): photo tiles
 *       with paper cards and bronze tiles with the title and short lines (calm.glance). The same hand-off as
 *       every calm section: the districts' contents fade, their ground fades evenly to white (CalmDistricts'
 *       --veil) while this block rises clear over it, and the tiles fade in as a whole as it comes up; then it
 *       scrolls on through.
 *   2 · the eight sectors on the same still ground (17 Dec 2026: no terracotta, cards after the user's
 *       reference: tall, rounded, the name on a soft white top, the photo below with a ridge-like edge): heading,
 *       card row and link pin as one block and the row pages sideways, four at a time; on phones the row is a
 *       swipe slider.
 * One ground for both parts: white with the faint contour map, held still (sticky) from the moment the numbers
 * land until the section ends, so the numbers fade out and the sectors fade in on it with nothing moving.
 * Heading block in the calm type levels (script, H3, H2, body) and the calm oval link instead of the pill button.
 * Content: `invest` in content/home.ts, shared with the home page.
 */

export function CalmInvest({ children, backdrop }: { children?: ReactNode; backdrop?: ReactNode }) {
  const root = useRef<HTMLElement>(null)
  const groundTopo = useRef<HTMLCanvasElement>(null)
  /** Where the sector cards are swiped: how far along they are, on the line under them. */
  const seen = useRef<HTMLDivElement>(null)
  const onSwipe = (e: UIEvent<HTMLDivElement>) => {
    const { scrollLeft, scrollWidth, clientWidth } = e.currentTarget
    const last = sectors.items.length - 1
    const at = Math.min(1, Math.max(0, scrollLeft / Math.max(1, scrollWidth - clientWidth))) * last
    seen.current?.style.setProperty('--seen', String((at + 1) / (last + 1)))
    const count = seen.current?.querySelector('b')
    if (count) count.textContent = String(Math.round(at) + 1)
  }
  // the faint topo map on the white half of the split at-a-glance, placed as in the masterplan (whole, centred)
  const splitTopo = useRef<HTMLCanvasElement>(null)
  useEffect(() => holdTopo(splitTopo.current), [])
  const lenis = useLenis()
  const lenisRef = useRef(lenis)
  useEffect(() => {
    lenisRef.current = lenis
  }, [lenis])
  const sectors = invest.sectors

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const q = gsap.utils.selector(el)
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      const draw = () => {
        // the faint contour map on the shared ground, as on the other white sections
        const g = groundTopo.current
        if (g) drawTopo(g, g.clientWidth, g.clientHeight)
        // the faint contour lines on every bronze tile (the pattern kept from before, light lines)
        q(`.${s.motif}`).forEach((m) => {
          const cv = m as HTMLCanvasElement
          const light = cv.parentElement?.dataset.tone === 'light'
          drawTopo(cv, cv.clientWidth, cv.clientHeight, light ? '58, 44, 34' : '255, 250, 240')
        })
      }
      draw()
      window.addEventListener('resize', draw)
      let recut: (() => void) | undefined

      // ── 1 · Numbers ──
      const statsBlock = q(`.${s.stats}`)[0] as HTMLElement
      const grid = q(
        GLANCE === 'split'
          ? `.${s.split}`
          : GLANCE === 'stats'
            ? `.${s.vStats}`
            : GLANCE === 'shapes'
              ? `.${s.shapes}`
              : GLANCE === 'pause'
                ? `.${s.pause}`
                : GLANCE === 'sheet'
                  ? `.${s.sheet}`
                  : `.${s.grid}`,
      )
      if (!reduced && GLANCE === 'pause') {
        const pause = q(`.${s.pause}`)[0] as HTMLElement
        const title = q(`.${s.pTitle}`)[0] as HTMLElement
        const lead = q(`.${(s.pLead ?? '').split(' ')[0]}`)
        const loose = q(`.${s.pPhoto}, .${s.pAside}`)
        const cards = q(`.${s.pCard}`)
        // (its class carries the type level too, so only its own name is used)
        const source = q(`.${(s.pSource ?? '').split(' ')[0]}`)
        // arriving: the block fades in as it rises over the districts' last screen, as before
        gsap.fromTo(
          pause,
          { autoAlpha: 0 },
          {
            autoAlpha: 1,
            ease: 'power1.inOut',
            scrollTrigger: { trigger: statsBlock, start: 'top 75%', end: 'top 20%', scrub: 0.6 },
          },
        )
        // where the title goes: its left edge on the page's left margin, its middle at the cards' middle, a little
        // smaller (measured from where it sits now, so it works at any size)
        // (layout offsets, not the box on screen, so a title already part-way along measures the same)
        const toLeft = () => {
          const side = parseFloat(getComputedStyle(pause).getPropertyValue('--side')) || 64
          const k = Number(getComputedStyle(pause).getPropertyValue('--to-scale')) || 0.62
          return {
            x: side - title.offsetLeft,
            y: pause.clientHeight * 0.5 - (title.offsetTop + title.offsetHeight / 2),
            k,
          }
        }
        const OUT = 0.5
        const total = PAUSE.first + PAUSE.move + LANDING.hold + OUT
        const landed = (on: boolean) => el.toggleAttribute('data-landed', on)
        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: statsBlock,
              start: 'top top',
              end: () => `+=${window.innerHeight * total}`,
              pin: true,
              scrub: 0.8,
              invalidateOnRefresh: true,
              onEnter: () => landed(true),
              onLeaveBack: () => landed(false),
              onRefresh: (self) => landed(self.progress > 0 || self.scroll() > self.end),
            },
          })
          // 1 · held a moment among the photos, then they drift and fade
          .to(
            loose,
            { autoAlpha: 0, y: -24, duration: PAUSE.move * 0.55, ease: 'sine.in', stagger: 0.05 },
            PAUSE.first,
          )
          // 2 · the title glides to the left
          .to(
            title,
            {
              x: () => toLeft().x,
              y: () => toLeft().y,
              scale: () => toLeft().k,
              duration: PAUSE.move,
              ease: 'sine.inOut',
            },
            PAUSE.first,
          )
          // (its small lead-in keeps its own size as the title shrinks)
          .to(lead, { scale: () => 1 / toLeft().k, duration: PAUSE.move, ease: 'sine.inOut' }, PAUSE.first)
          // 3 · the cards come up one after another, the land first
          .fromTo(
            cards,
            { autoAlpha: 0, y: 48 },
            { autoAlpha: 1, y: 0, duration: PAUSE.move * 0.6, ease: 'sine.out', stagger: PAUSE.move * 0.1 },
            PAUSE.first + PAUSE.move * 0.35,
          )
          .fromTo(source, { autoAlpha: 0 }, { autoAlpha: 0.7, duration: 0.3 }, PAUSE.first + PAUSE.move * 0.8)
          // 4 · held, then all of it fades as the sectors rise into the screen
          .to([title, ...cards, ...source], { autoAlpha: 0, duration: OUT }, total - OUT)
      }
      if (!reduced && GLANCE !== 'pause') {
        // The same hand-off as between every calm section: one ground at the seam, the leaving contents fade
        // out, the arriving ones fade in as a whole as they come up (as the King's Vision does). Here the
        // districts' ground fades to white underneath while this block rises clear over it; the section's own
        // ground (.ground) takes over once landed, when the two already match.
        if (GLANCE === 'split' && DISTRICTS_HANDOFF === 'scroll') {
          // The plain scroll hand-off (user, 21 Dec 2026), with the hero's own entrance (user, 21 Dec 2026): each
          // picture opens from a band 41% down and 10px in to its whole frame as the page scrolls up (the hero film's
          // clip), and the title comes in letter by letter, each rising out of its word, as the hero title after the
          // preloader. The light copy inside the small photo is split and timed the same, so the two stay lined up.
          const pictures = q(`.${s.sRight} > img, .${s.sPortrait}`)
          gsap.fromTo(
            pictures,
            { clipPath: 'inset(41% 10px 10px 10px)' },
            {
              clipPath: 'inset(0% 0px 0px 0px)',
              ease: 'power1.inOut',
              scrollTrigger: { trigger: statsBlock, start: 'top bottom', end: 'top top', scrub: 0.8 },
            },
          )
          const titles = q(`.${(s.sTitle ?? '').split(' ')[0]}`) as HTMLElement[]
          const splits = titles.map((t) => letters(t))
          const texts = q(`.${(s.sLine ?? '').split(' ')[0]}`) as HTMLElement[]
          const tl = gsap.timeline({
            scrollTrigger: { trigger: statsBlock, start: 'top 45%', toggleActions: 'play none none reverse' },
          })
          splits.forEach((sp) => tl.fromTo(sp, FROM_LETTER, RISE, 0))
          // The paragraph's lines are cut for the width they are in, and cut again when it changes: kept from a phone, they
          // left the desktop with a narrow column of broken lines (user, 21 Dec 2026).
          let lineSplit: SplitText | undefined
          let lineIn: gsap.core.Tween | undefined
          const cutLines = () => {
            lineIn?.kill()
            lineSplit?.revert()
            // the one this width shows
            const line = texts.find((t) => t.offsetParent) ?? texts[0]!
            lineSplit = SplitText.create(line, { type: 'lines', mask: 'lines' })
            lineIn = gsap.fromTo(
              lineSplit.lines,
              { yPercent: 105 },
              { yPercent: 0, duration: 0.75, ease: 'sine.out', stagger: 0.08 },
            )
            const at = tl.time()
            tl.add(lineIn, 0.6).time(0, true).time(at, true)
          }
          cutLines()
          // after ScrollTrigger's refresh, not on the resize itself: until then the pinned block keeps its old width
          const half = texts[0]!.parentElement as HTMLElement
          let cutAt = half.offsetWidth
          recut = () => {
            if (half.offsetWidth === cutAt) return
            cutAt = half.offsetWidth
            cutLines()
          }
          ScrollTrigger.addEventListener('refresh', recut)
        } else {
          gsap.fromTo(
            grid,
            { autoAlpha: 0 },
            {
              autoAlpha: 1,
              ease: 'power1.inOut',
              // overlapping the districts' fade-out, so no screen is left empty in between (user, 17 Dec 2026)
              scrollTrigger: { trigger: statsBlock, start: 'top 75%', end: 'top 20%', scrub: 0.6 },
            },
          )
        }
        // Landed: the whole 3 × 3 fits one screen. The shared ground comes on, the grid holds LANDING.hold
        // screens, then its tiles fade over OUT more while the sectors already rise into the screen on the same
        // ground (they are pulled up by OUT screens in the CSS), so no empty screen comes between them.
        const landed = (on: boolean) => el.toggleAttribute('data-landed', on)
        // (user, 21 Dec 2026: the split page is not faded out: after its hold it simply scrolls on, over the same ground)
        const OUT = SCROLLS_ON ? 0 : 0.5
        // the sheet / the woven grid fade tile by tile; the picture fades as one, its lines and corners with it
        const tiles = q(
          GLANCE === 'split'
            ? `.${s.split}`
            : GLANCE === 'stats'
              ? `.${s.vStats}`
              : GLANCE === 'shapes'
                ? `.${s.shapes}`
                : GLANCE === 'sheet'
                  ? `.${s.sheet} > *`
                  : `.${s.tile}`,
        )
        // stats: the four cards are not driven by the scroll; once landed they come in on their own, one after
        // another (as in the previous version), and go again if you scroll back above the section
        const statCards = q(GLANCE === 'split' ? `.${s.sFigure}` : `.${s.vSlide}`)
        let cardsIn = false
        const showCards = (on: boolean) => {
          if ((GLANCE !== 'stats' && GLANCE !== 'split') || on === cardsIn) return
          cardsIn = on
          gsap.to(
            statCards,
            on
              ? { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.32, overwrite: true }
              : { autoAlpha: 0, y: 40, duration: 0.3, overwrite: true },
          )
        }
        if (GLANCE === 'stats' || GLANCE === 'split') gsap.set(statCards, { autoAlpha: 0, y: 40 })
        // over the picture the nav and the line mark are light, until it fades
        if (GLANCE === 'shapes' || GLANCE === 'stats')
          (['calmNav', 'calmMark'] as const).forEach((key) =>
            ScrollTrigger.create({
              trigger: statsBlock,
              start: 'top top+=60',
              end: () => `+=${window.innerHeight * (LANDING.hold + OUT * 0.5)}`,
              onToggle: (self) => setTone(key, self.isActive ? 'light' : null),
            }),
          )
        let lastL = 0
        ScrollTrigger.create({
          trigger: statsBlock,
          // taller than the screen (a very short phone): it holds once its foot is in view, so nothing is cut off
          start: () => (statsBlock.offsetHeight > window.innerHeight + 1 ? 'bottom bottom' : 'top top'),
          end: () => `+=${window.innerHeight * (LANDING.hold + OUT)}`,
          pin: true,
          invalidateOnRefresh: true,
          onEnter: () => {
            landed(true)
            showCards(true)
          },
          onLeaveBack: () => {
            landed(false)
            showCards(false)
          },
          onUpdate: (self) => {
            if (SCROLLS_ON) return
            const l = Math.max(0, (self.progress * (LANDING.hold + OUT) - LANDING.hold) / OUT)
            if (l > 0 || lastL > 0) gsap.set(tiles, { autoAlpha: 1 - Math.min(1, l) })
            lastL = l
          },
          // already past it (a reload partway down the page)
          onRefresh: (self) => {
            const past = self.progress > 0 || self.scroll() > self.end
            landed(past)
            if (past) showCards(true)
          },
        })
      }

      // Leaving it for the sectors: one ground all the way. The split page's white is clear by now (the shared ground is
      // the same white), its own map stands still while the words and the picture scroll up over it, and it hands
      // softly over to the ground's map, on which the sectors come in.
      if (!reduced && SCROLLS_ON) {
        const own = q(`.${s.sTopo}`)
        const shared = groundTopo.current
        gsap.set(shared, { transition: 'none' })
        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: q(`.${s.sectors}`)[0],
              start: 'top bottom',
              end: 'top top',
              scrub: true,
              invalidateOnRefresh: true,
            },
          })
          .fromTo(own, { y: 0 }, { y: () => window.innerHeight, duration: 1 }, 0)
          .fromTo(own, { opacity: 0.5 }, { opacity: 0, duration: 0.5 }, 0)
          .fromTo(shared, { opacity: 0 }, { opacity: 0.45, duration: 0.6 }, 0.2)
      }

      // In reduced motion nothing rises: the ground is simply on.
      if (reduced) el.setAttribute('data-landed', '')

      // ── 2 · Sectors: the row pins in the middle and pages sideways, a page per stretch of scroll ──
      const passCards = () => {
        const block = q(`.${s.sectors}`)[0] as HTMLElement
        const row = q(`.${c.row}`)[0] as HTMLElement
        const cards = q(`.${c.card}`)
        if (reduced) return () => {}
        // Coming in as the hero does (user, 21 Dec 2026): each card opens from the hero film's band to its whole
        // frame as the page scrolls up, and the title comes in letter by letter, then the names on the cards.
        gsap.fromTo(cards, BAND, {
          ...OPEN,
          scrollTrigger: { trigger: block, start: 'top bottom', end: 'top top', scrub: 0.8 },
        })
        const tl = gsap.timeline({
          scrollTrigger: { trigger: block, start: 'top 62%', toggleActions: 'play none none reverse' },
        })
        q(`[data-sector-head]`).forEach((part, i) => {
          if (part.matches('div')) tl.fromTo(part, FROM_SMALL, SMALL, 0.7)
          else tl.fromTo(letters(part), FROM_LETTER, RISE, i * 0.2)
        })
        cards.forEach((card, i) => {
          // (the ones waiting off screen come in with the fourth)
          const at = 0.5 + Math.min(i, 3) * 0.14
          const part = (name: string | undefined) => card.querySelector(cls(name))
          tl.fromTo(part(c.top), FROM_SMALL, SMALL, at)
            .fromTo(letters(part(c.name)), FROM_LETTER, RISE, at)
            .fromTo(part(c.line), { y: 14, opacity: 0 }, smallTo(0.85), at + 0.25)
        })
        // Small screens swipe the row instead (CalmSectors.module.css).
        if (!window.matchMedia(STRIPS).matches) return () => {}
        // Landed: the screen holds while the row passes, from the first card at the left margin to the last one at
        // the right margin, with a short rest at each end; then the page goes on.
        const travel = () => Math.max(0, row.scrollWidth - window.innerWidth)
        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: block,
              start: 'top top',
              end: () => `+=${travel() * 1.25}`,
              pin: true,
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
          })
          .to(row, { x: () => -travel(), duration: 1 }, 0.07)
          .to({}, { duration: 0.18 })
        return () => {}
      }

      const openStrips = () => {
        const track = q(`.${s.track}`)[0] as HTMLElement
        const cards = q(`.${s.card}`) as HTMLElement[]
        const prev = q(`.${s.prev}`)[0] as HTMLButtonElement
        const next = q(`.${s.next}`)[0] as HTMLButtonElement
        const perView = () => Number(getComputedStyle(track).getPropertyValue('--per')) || 4
        // Strips (user, 17 Dec 2026, feedback 10's demo): on wide screens the eight cards sit side by side as strips
        // and one opens at a time, so there is no paging.
        const strips = () => window.matchMedia(STRIPS).matches
        const pages = () => (strips() ? 1 : Math.max(1, Math.ceil(cards.length / perView())))
        let page = -1

        // Phones (one card a page): the row is a sideways slider instead. It is swiped (native scroll with
        // snap points, see the CSS) or moved with Prev / Next, and scrolling down goes straight on.
        const win = q(`.${s.window}`)[0] as HTMLElement
        const swipes = () => perView() === 1
        const leftOf = (k: number) => (cards[k]?.offsetLeft ?? 0) - (cards[0]?.offsetLeft ?? 0)
        const showPage = (k: number) => {
          page = k
          prev.disabled = k === 0
          next.disabled = k === pages() - 1
        }
        const onSwipe = () => {
          if (!swipes()) return
          showPage(Math.max(0, Math.min(pages() - 1, Math.round(win.scrollLeft / (leftOf(1) || 1)))))
        }
        win.addEventListener('scroll', onSwipe, { passive: true })

        const goTo = (k: number, instant = false) => {
          const last = pages() - 1
          k = Math.max(0, Math.min(last, k))
          if (swipes()) {
            showPage(k)
            gsap.set(track, { x: 0 })
            win.scrollTo({ left: leftOf(k), behavior: instant || reduced ? 'auto' : 'smooth' })
            return
          }
          if (k === page && !instant) {
            showPage(k)
            return
          }
          showPage(k)
          win.scrollLeft = 0
          const x = -leftOf(k * perView())
          gsap.to(track, { x, duration: instant || reduced ? 0 : 0.9, ease: 'power3.inOut', overwrite: true })
        }

        // The heading and the row pin together as one block. It is laid out to fit one screen; if a short screen
        // can't fit it, it pins once its bottom reaches the bottom. On phones the row is swiped, so the screen
        // holds for a stretch of scroll (time to swipe through the sectors) instead of paging.
        const block = q(`.${s.sectors}`)[0] as HTMLElement
        const LOCK = 0.8
        const total = () => window.innerHeight * (swipes() ? (reduced ? 0 : LOCK) : pages() - 1)

        const pin = ScrollTrigger.create({
          trigger: block,
          start: () => (block.offsetHeight > window.innerHeight + 1 ? 'bottom bottom' : 'top top'),
          end: () => `+=${total()}`,
          pin: !reduced,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (!swipes()) goTo(Math.round(self.progress * (pages() - 1)))
          },
          onRefresh: (self) => {
            if (swipes()) {
              gsap.killTweensOf(track)
              gsap.set(track, { x: 0 })
              onSwipe()
            } else goTo(Math.round(self.progress * (pages() - 1)), true)
          },
        })

        // Arriving on the same ground (user, 16 Dec 2026: the words and cards come in, not just the layout): as it
        // comes up, the heading rises and fades in line by line, then the cards one after another, then the arrows
        // and the link; they go back the same way when you scroll back. The calm entrance used across /calm (rise
        // 28px, fade, power2.out, 0.1s apart). The arrows fade by filter, so a disabled one keeps its own dimming.
        if (!reduced) {
          const rise = { y: 0, autoAlpha: 1, ease: 'power2.out' }
          gsap
            .timeline({
              scrollTrigger: { trigger: block, start: 'top 70%', toggleActions: 'play none none reverse' },
            })
            .fromTo(
              q(`.${s.head} > :not(.${s.title}), .${s.title} > span`),
              { y: 28, autoAlpha: 0 },
              { ...rise, duration: 1, stagger: 0.1 },
              0,
            )
            .fromTo(cards, { y: 40, autoAlpha: 0 }, { ...rise, duration: 1.1, stagger: 0.1 }, 0.35)
            .fromTo(
              [prev, next],
              { filter: 'opacity(0)' },
              { filter: 'opacity(1)', duration: 0.8, ease: 'power2.out' },
              0.8,
            )
            .fromTo(q(`.${s.cta}`), { y: 20, autoAlpha: 0 }, { ...rise, duration: 0.9 }, 0.9)
        }

        // Prev / Next scroll to that page's spot in the pin (on phones, and in reduced motion, they just
        // move the row).
        const step = (d: number) => {
          const k = Math.max(0, Math.min(pages() - 1, page + d))
          if (swipes() || reduced || pages() < 2) return goTo(k)
          const y = pin.start + (k / (pages() - 1)) * total()
          if (lenisRef.current) lenisRef.current.scrollTo(y, { duration: 1 })
          else window.scrollTo({ top: y, behavior: 'smooth' })
        }
        // Strips: hover, click or the arrow keys open one; Prev / Next step through them.
        let open = 0
        const openAt = (k: number) => {
          open = (k + cards.length) % cards.length
          cards.forEach((c, i) => (c.dataset.on = i === open ? 'true' : 'false'))
        }
        // The first strip is open by default; hovering opens another for as long as the pointer stays, a click keeps
        // it open (user, 17 Dec 2026).
        let picked = 0
        openAt(0)
        const onLeave = () => strips() && openAt(picked)
        win.addEventListener('mouseleave', onLeave)
        cards.forEach((c, i) => {
          c.tabIndex = 0
          c.addEventListener('mouseenter', () => strips() && openAt(i))
          c.addEventListener('click', () => {
            if (!strips()) return
            picked = i
            openAt(i)
          })
          c.addEventListener('focus', () => strips() && openAt(i))
        })
        const onKey = (e: KeyboardEvent) => {
          if (!strips() || !win.contains(document.activeElement)) return
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault()
            openAt(open + (e.key === 'ArrowRight' ? 1 : -1))
            picked = open
            cards[open]?.focus({ preventScroll: true })
          }
        }
        window.addEventListener('keydown', onKey)
        const onPrev = () => (strips() ? openAt(open - 1) : step(-1))
        const onNext = () => (strips() ? openAt(open + 1) : step(1))
        prev.addEventListener('click', onPrev)
        next.addEventListener('click', onNext)
        return () => {
          window.removeEventListener('keydown', onKey)
          win.removeEventListener('mouseleave', onLeave)
          prev.removeEventListener('click', onPrev)
          next.removeEventListener('click', onNext)
          win.removeEventListener('scroll', onSwipe)
        }
      }
      const leaveSectors = SECTORS === 'cards' ? passCards() : openStrips()

      // The nav and line mark turn dark over the white, from when the districts have half turned to it to the
      // end of the section (the sectors are on the same white). Made after both pins, so the section's end is
      // measured with their scroll lengths in it.

      darkWhile(el, 'calmNav', reduced ? 'top top+=40' : 'top 50%', 'bottom top+=40')
      darkWhile(el, 'calmMark', reduced ? 'top bottom-=60' : 'top 50%', 'bottom bottom-=60')

      return () => {
        window.removeEventListener('resize', draw)
        if (recut) ScrollTrigger.removeEventListener('refresh', recut)
        leaveSectors()
      }
    },
    { scope: root },
  )

  return (
    <section
      ref={root}
      id="invest"
      className={s.invest}
      data-handoff={DISTRICTS_HANDOFF}
      data-leave={SCROLLS_ON ? 'scroll' : 'dissolve'}
      aria-label={sectors.kicker}
    >
      {/* The shared ground: white with the faint contour map, held still behind both parts */}
      <div className={s.ground} aria-hidden>
        <canvas ref={groundTopo} className={s.groundTopo} />
        {/* what follows can lay its own ground over the white here, faded in evenly (CalmThread's fields) */}
        {backdrop}
      </div>

      {/* 1 · Gelephu, at a glance: one photo in shapes (21 Dec 2026), two steps, the ruled sheet, or the woven grid */}
      {GLANCE === 'split' && (
        <div className={s.stats}>
          <div className={s.split}>
            <div className={s.sLeft}>
              <canvas ref={splitTopo} className={s.sTopo} aria-hidden />
              <h2 className={s.sTitle}>
                <span className={s.sLead}>{calm.glanceSplit.title[0]}</span>
                <span>{calm.glanceSplit.title[1]}</span>
                <span className={s.sIndent}>{calm.glanceSplit.title[2]}</span>
              </h2>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className={s.sPortrait}
                src={calm.glanceSplit.photos.portrait.src}
                alt={calm.glanceSplit.photos.portrait.alt}
                loading="lazy"
              />
              {/* the full line, and the short one phones show in its place */}
              <p className={s.sLine}>{calm.glanceSplit.line}</p>
              <p className={s.sLine} data-short>
                {calm.glanceSplit.lineShort}
              </p>
            </div>
            <div className={s.sRight} data-tone="dark">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={calm.glanceSplit.photos.main.src}
                alt={calm.glanceSplit.photos.main.alt}
                loading="lazy"
              />
              <ul className={s.sFigures}>
                {invest.stats.map((st) => (
                  <li key={st.label} className={s.sFigure}>
                    <p className={s.sValue}>
                      {st.value}
                      {st.unit && <span className={s.sUnit}>{st.unit}</span>}
                    </p>
                    <div>
                      <p className={s.sLabel}>{st.label}</p>
                      <p className={s.sSource}>
                        {st.source} · as of {st.asOf}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
      {GLANCE === 'stats' && (
        <div className={s.stats}>
          <div className={s.vStats}>
            <div className={s.vBack} aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={invest.statsBackground} alt="" loading="lazy" />
            </div>
            <div className={s.vShade} aria-hidden />
            <div className={s.vRow}>
              {invest.stats.map((st, i) => (
                <article key={i} className={s.vSlide}>
                  <div className={s.vPhoto}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={st.photo} alt="" loading="lazy" />
                  </div>
                  <div className={s.vInfo}>
                    <p className={s.vValue}>
                      {st.value}
                      {st.unit && <span className={s.vUnit}>{st.unit}</span>}
                    </p>
                    <div className={s.vMeta}>
                      <p className={s.vLabel}>{st.label}</p>
                      <p className={s.vSource}>
                        Source: {st.source} · as of {st.asOf}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
      {GLANCE === 'shapes' && (
        <div className={s.stats}>
          <div className={s.shapes}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className={s.shapesPhoto}
              src={calm.glanceShapes.photo}
              alt={calm.glanceShapes.alt}
              loading="lazy"
            />
            {/* the white in the rounded corners, and the fine grid lines (as in the reference) */}
            <span className={s.shapesCorners} aria-hidden>
              {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'].map((k) => (
                <i key={k} data-c={k} />
              ))}
            </span>
            <span className={s.shapesLines} aria-hidden />
            <h2 className={s.shapesTitle}>
              <span className={s.shapesLead}>{calm.glanceShapes.title[0]}</span>{' '}
              <span>{calm.glanceShapes.title[1]}</span>
            </h2>
            {calm.glancePause.cards.map((c, i) => (
              <p key={c.edge} className={s.shapesFigure} data-i={i}>
                <span>{c.value}</span> <em>{c.word}</em>
              </p>
            ))}
            <p className={s.shapesSource}>{calm.glancePause.source}</p>
            <a className={s.shapesLink} href={calm.glanceShapes.link.href}>
              {calm.glanceShapes.link.label}
            </a>
          </div>
        </div>
      )}
      {GLANCE === 'pause' && (
        <div className={s.stats}>
          <div className={s.pause}>
            {calm.glancePause.photos.map((ph, i) => (
              <figure key={ph.src} className={s.pPhoto} data-i={i}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ph.src} alt="" loading="lazy" />
                <figcaption className={s.pLabel}>{ph.label}</figcaption>
              </figure>
            ))}
            <p className={s.pAside} aria-hidden>
              {calm.glancePause.aside}
            </p>
            <div className={s.pTitleBox}>
              <h2 className={s.pTitle}>
                <span className={s.pLead}>{calm.glancePause.title[0]}</span>{' '}
                <span className={s.pRest}>{calm.glancePause.title[1]}</span>
              </h2>
            </div>
            <ul className={s.pCards}>
              {calm.glancePause.cards.map((c, i) => (
                <li key={c.edge} className={s.pCard} data-i={i}>
                  <canvas className={s.motif} aria-hidden />
                  {i === 1 && (
                    <span
                      className={s.pGlyph}
                      style={{ '--mark': 'url(/images/calm/nature.svg)' } as CSSProperties}
                      aria-hidden
                    />
                  )}
                  <p className={s.pNote}>{c.note}</p>
                  <p className={s.pFigure}>
                    <span className={s.pValue}>{c.value}</span>
                    <span className={s.pWord}>{c.word}</span>
                  </p>
                  <span className={s.pEdge} aria-hidden>
                    {c.edge}
                  </span>
                  <span className={s.pEdge} data-side="end" aria-hidden>
                    gmc.bt
                  </span>
                </li>
              ))}
            </ul>
            <p className={s.pSource}>{calm.glancePause.source}</p>
          </div>
        </div>
      )}
      {GLANCE === 'sheet' && (
        <div className={s.stats}>
          <div className={s.sheet}>
            <header className={s.sheetHead}>
              <p className={s.sheetKicker}>{calm.glanceSheet.kicker}</p>
              <h2 className={s.sheetTitle}>
                <span className={s.sheetLead}>{calm.glanceSheet.title[0]}</span> {calm.glanceSheet.title[1]}
              </h2>
            </header>
            <ul className={s.cells}>
              {calm.glanceSheet.photos.map((ph) => (
                <li key={ph.src} className={s.sheetPhoto} style={{ gridArea: ph.area }} aria-hidden>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ph.src} alt="" loading="lazy" />
                </li>
              ))}
              {calm.glanceSheet.cells.map((c, i) => (
                <li
                  key={c.label}
                  className={s.cell}
                  data-photo={c.photo || undefined}
                  style={{ gridArea: c.area }}
                >
                  <p className={s.cellTop}>
                    <span className={s.cellNo}>{String(i + 1).padStart(2, '0')}</span>
                    {c.label}
                  </p>
                  <p className={s.cellFoot}>
                    <span className={s.cellValue}>{c.value}</span>
                    <span className={s.cellLine}>{c.line}</span>
                  </p>
                  <span className={s.cellMark} aria-hidden />
                </li>
              ))}
            </ul>
            <p className={s.sheetSource}>{calm.glanceSheet.source}</p>
          </div>
        </div>
      )}
      {GLANCE === 'woven' && (
        <div className={s.stats}>
          <ul className={s.grid}>
            {calm.glance.tiles.map((tile, i) => {
              if (tile.kind === 'card')
                return (
                  <li key={i} className={`${s.tile} ${s.photoTile}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={tile.image} alt={tile.alt} loading="lazy" />
                    <div className={s.paper}>
                      <p className={s.paperLabel}>{tile.label}</p>
                      <span className={s.paperMark} aria-hidden />
                      <p className={s.paperValue}>{tile.value}</p>
                      <p className={s.paperLine}>{tile.line}</p>
                    </div>
                  </li>
                )
              return (
                <li key={i} className={s.tile} data-tone="tan">
                  <canvas className={s.motif} aria-hidden />
                  {tile.kind === 'title' && (
                    <h2 className={s.glanceTitle}>
                      {tile.lines[0]} <em>{tile.lines[1]}</em>
                    </h2>
                  )}
                  {tile.kind === 'figure' && (
                    <p className={s.plain}>
                      <em>{tile.before}</em> <span className={s.big}>{tile.value}</span> <em>{tile.after}</em>
                    </p>
                  )}
                  {tile.kind === 'date' && (
                    <p className={s.plain}>
                      <span className={s.date}>{tile.value}</span> <em>{tile.after}</em>
                    </p>
                  )}
                  {tile.kind === 'woven' && (
                    <p className={s.plain}>
                      <em>{tile.before}</em> <span className={s.woven}>{tile.word}</span>
                      <a className={s.more} href={tile.href} aria-label={tile.label}>
                        <Arrow dir="next" />
                      </a>
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
          {/* the figures' source line, hidden for now (user, 17 Dec 2026); the copy stays in calm.glance.source */}
        </div>
      )}

      {/* 2 · The eight sectors */}
      {/* data-thread-leave: the section after fades these out as it arrives (the calm hand-off) */}
      {SECTORS === 'cards' ? (
        <div id="sectors" className={`${s.sectors} ${c.block}`} data-thread-leave>
          <header className={c.head}>
            <div>
              <p className={c.script} data-sector-head>
                {sectors.script} {sectors.kicker.toLowerCase()}
              </p>
              <h2 className={c.title}>
                {calm.sectorsTitle.map((line) => (
                  <span key={line} data-sector-head>
                    {line}
                  </span>
                ))}
              </h2>
            </div>
            <div data-sector-head>
              <CalmButton href={sectors.cta.href} label={sectors.cta.label} />
            </div>
          </header>
          <div className={c.window} onScroll={onSwipe}>
            <ul className={c.row}>
              {sectors.items.map((it, i) => (
                <li
                  key={it.name}
                  className={c.card}
                  style={{ '--pattern': sectorPatterns[i] } as CSSProperties}
                >
                  <div className={c.words}>
                    <div className={c.top}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        className={c.mark}
                        src="/images/gmc-logo-color.png"
                        alt=""
                        width={238}
                        height={240}
                      />
                      <p className={c.number}>{String(i + 1).padStart(2, '0')}</p>
                    </div>
                    <div>
                      <h3 className={c.name}>{it.name}</h3>
                      <p className={c.line}>{calm.sectorLines[i]}</p>
                    </div>
                  </div>
                  <div className={`${s.cardImage} ${c.image}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={it.image} alt="" loading="lazy" />
                  </div>
                </li>
              ))}
            </ul>
          </div>
          {/* phones: a line that fills as the cards are swiped, and which of the eight shows (user, 22 Dec 2026) */}
          <div
            ref={seen}
            className={c.seen}
            style={{ '--seen': 1 / sectors.items.length } as CSSProperties}
            aria-hidden
          >
            <span className={c.seenLine} />
            <p className={c.seenCount}>
              <b>1</b>/{sectors.items.length}
            </p>
          </div>
        </div>
      ) : (
        <div className={s.sectors} data-thread-leave>
          <header className={s.head}>
            {/* one Lora Italic line (user, 16 Dec 2026): "Opportunities for investors" */}
            <p className={s.script}>
              {sectors.script} {sectors.kicker.toLowerCase()}
            </p>
            <h2 className={s.title}>
              {calm.sectorsTitle.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h2>
            <p className={s.body}>{sectors.body}</p>
          </header>

          <div className={s.stage}>
            <button type="button" className={`${s.nav} ${s.prev}`} aria-label="Previous sectors">
              <span className={s.diamond}>
                <Arrow dir="prev" />
              </span>
              {sectors.prev}
            </button>

            <div className={s.window}>
              <ul className={s.track}>
                {sectors.items.map((it, i) => (
                  <li key={it.name} className={s.card}>
                    <div className={s.cardWords}>
                      <p className={s.cardMeta}>
                        {/* one plain number (user, 17 Dec 2026) */}
                        {i + 1}
                      </p>
                      <h3 className={s.cardTitle}>{it.name}</h3>
                      <span className={s.cardRule} aria-hidden />
                    </div>
                    <div className={s.cardImage}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={it.image} alt="" loading="lazy" />
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <button type="button" className={`${s.nav} ${s.next}`} aria-label="Next sectors">
              <span className={s.diamond}>
                <Arrow dir="next" />
              </span>
              {sectors.next}
            </button>
          </div>

          {/* the calm oval link, as in GMC City now and the masterplan card */}
          <div className={s.cta}>
            <CalmButton href={sectors.cta.href} label={sectors.cta.label} />
          </div>
        </div>
      )}

      {/* 3 · What follows on the same ground (16 Dec 2026: "Your thread starts here") */}
      {children}
    </section>
  )
}
