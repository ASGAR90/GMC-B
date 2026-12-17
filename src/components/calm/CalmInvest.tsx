'use client'

import { useLenis } from 'lenis/react'
import { type ReactNode, useEffect, useRef } from 'react'

import { calm, invest } from '@/content/home'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { LANDING } from '@/lib/motion'

import { drawTopo } from '../intro/topo'
import { CalmButton } from './CalmButton'
import s from './CalmInvest.module.css'
import { darkWhile } from './tone'

/** Wide screens with motion: the sectors as opening strips. */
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

      // ── 1 · Numbers ──
      const statsBlock = q(`.${s.stats}`)[0] as HTMLElement
      const grid = q(`.${s.grid}`)
      if (!reduced) {
        // The same hand-off as between every calm section: one ground at the seam, the leaving contents fade
        // out, the arriving ones fade in as a whole as they come up (as the King's Vision does). Here the
        // districts' ground fades to white underneath while this block rises clear over it; the section's own
        // ground (.ground) takes over once landed, when the two already match.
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
        // Landed: the whole 3 × 3 fits one screen. The shared ground comes on, the grid holds LANDING.hold
        // screens, then its tiles fade over OUT more while the sectors already rise into the screen on the same
        // ground (they are pulled up by OUT screens in the CSS), so no empty screen comes between them.
        const landed = (on: boolean) => el.toggleAttribute('data-landed', on)
        const OUT = 0.5
        const tiles = q(`.${s.tile}`)
        let lastL = 0
        ScrollTrigger.create({
          trigger: statsBlock,
          start: 'top top',
          end: () => `+=${window.innerHeight * (LANDING.hold + OUT)}`,
          pin: true,
          invalidateOnRefresh: true,
          onEnter: () => landed(true),
          onLeaveBack: () => landed(false),
          onUpdate: (self) => {
            const l = Math.max(0, (self.progress * (LANDING.hold + OUT) - LANDING.hold) / OUT)
            if (l > 0 || lastL > 0) gsap.set(tiles, { autoAlpha: 1 - Math.min(1, l) })
            lastL = l
          },
          // already past it (a reload partway down the page)
          onRefresh: (self) => landed(self.progress > 0 || self.scroll() > self.end),
        })
      }

      // In reduced motion nothing rises: the ground is simply on.
      if (reduced) el.setAttribute('data-landed', '')

      // ── 2 · Sectors: the row pins in the middle and pages sideways, a page per stretch of scroll ──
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

      // The nav and line mark turn dark over the white, from when the districts have half turned to it to the
      // end of the section (the sectors are on the same white). Made after both pins, so the section's end is
      // measured with their scroll lengths in it.
      // The sectors on the demo's golden brown (user, 17 Dec 2026), with the contour map in light lines over it,
      // drawn twice over so the faint lines read on the dark gold.
      const gold = q(`.${s.goldTopo}`)[0] as HTMLCanvasElement | undefined
      const drawGold = () => {
        if (!gold) return
        const r = gold.getBoundingClientRect()
        drawTopo(gold, r.width, r.height, '244, 239, 225')
        gold.getContext('2d')?.drawImage(gold, 0, 0)
      }
      drawGold()
      window.addEventListener('resize', drawGold)

      darkWhile(el, 'calmNav', reduced ? 'top top+=40' : 'top 50%', 'bottom top+=40')
      darkWhile(el, 'calmMark', reduced ? 'top bottom-=60' : 'top 50%', 'bottom bottom-=60')

      return () => {
        window.removeEventListener('resize', draw)
        window.removeEventListener('keydown', onKey)
        window.removeEventListener('resize', drawGold)
        win.removeEventListener('mouseleave', onLeave)
        prev.removeEventListener('click', onPrev)
        next.removeEventListener('click', onNext)
        win.removeEventListener('scroll', onSwipe)
      }
    },
    { scope: root },
  )

  return (
    <section ref={root} id="invest" className={s.invest} aria-label={sectors.kicker}>
      {/* The shared ground: white with the faint contour map, held still behind both parts */}
      <div className={s.ground} aria-hidden>
        <canvas ref={groundTopo} className={s.groundTopo} />
        {/* what follows can lay its own ground over the white here, faded in evenly (CalmThread's fields) */}
        {backdrop}
      </div>

      {/* 1 · Gelephu, at a glance: the 3 × 3 woven grid (feedback by section, 04) */}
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

      {/* 2 · The eight sectors */}
      {/* data-thread-leave: the section after fades these out as it arrives (the calm hand-off) */}
      <div className={s.sectors} data-thread-leave>
        <canvas className={s.goldTopo} aria-hidden />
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

      {/* 3 · What follows on the same ground (16 Dec 2026: "Your thread starts here") */}
      {children}
    </section>
  )
}
