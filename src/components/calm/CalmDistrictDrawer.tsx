'use client'

import { useLenis } from 'lenis/react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'

import { calm } from '@/content/home'

import a2 from './CalmAct2.module.css'
import s from './CalmDistrictDrawer.module.css'

const noop = () => () => {}
const pad = (n: number) => String(n).padStart(2, '0')

/**
 * A district's drawer (17 Dec 2026), as clean as the user's reference: it slides in from the right when a district
 * is chosen on the map or in the list. All on white: the district's category and close over a fine line, its
 * picture (with Now / Concept over it: the site today or as planned), its name and its line, and the site's oval link
 * to the 3D experience at the foot. Esc, the close button or a click outside closes it; the page holds still while it is
 * open. Rendered on the body, so the pinned section around it cannot trap it.
 *
 * The button's target is a PLACEHOLDER (calm.districts.drawer).
 */
export function CalmDistrictDrawer({
  open,
  onPick,
  onClose,
}: {
  open: number | null
  onPick: (i: number) => void
  onClose: () => void
}) {
  const panel = useRef<HTMLElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const back = useRef<HTMLElement | null>(null)
  const lenis = useLenis()
  // the last district shown stays drawn while the drawer slides away
  const [shown, setShown] = useState(0)
  // on the client only (the drawer is drawn on the body)
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  )
  const d = calm.districts
  const t = d.drawer
  const isOpen = open !== null
  // the latest close, read by the key handler (so the open/close effect below runs only when the drawer opens or
  // closes, not on every render: it remembers what had focus before it opened and gives focus back there)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  if (open !== null && open !== shown) setShown(open)
  // Now / Concept on the picture: the concept (the render) first; the choice holds while stepping between districts,
  // so the same view can be compared from one to the next
  const [view, setView] = useState<'now' | 'concept'>('concept')
  // which way the arrows last moved (+1 next, -1 back): the picture and words slide in from that side
  const [dir, setDir] = useState(1)
  const n = d.stops.length
  const step = (by: 1 | -1) => {
    setDir(by)
    onPick((shown + by + n) % n)
  }
  const stepRef = useRef(step)
  useEffect(() => {
    stepRef.current = step
  })

  // Opening: hold the page, move focus into the drawer; closing: give both back.
  useEffect(() => {
    if (!isOpen) return
    back.current = document.activeElement as HTMLElement | null
    lenis?.stop()
    closeBtn.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current()
      // the arrow keys move between districts, as the arrows do
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        stepRef.current(e.key === 'ArrowRight' ? 1 : -1)
      }
      // keep Tab inside the drawer
      if (e.key !== 'Tab' || !panel.current) return
      const f = Array.from(
        panel.current.querySelectorAll<HTMLElement>('button, a[href], [tabindex]:not([tabindex="-1"])'),
      )
      const first = f[0]
      const last = f[f.length - 1]
      if (!first || !last) return
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      lenis?.start()
      back.current?.focus({ preventScroll: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on opening and closing (see closeRef)
  }, [isOpen])

  if (!mounted) return null
  const i = shown
  const name = d.stops[i] ?? ''
  const image = d.sectors[i]?.image
  const nowImage = (d.sectors[i] as { now?: string } | undefined)?.now ?? t.now

  return createPortal(
    <div className={s.root} data-open={isOpen} inert={!isOpen}>
      <div className={s.backdrop} onClick={onClose} aria-hidden />
      <aside
        ref={panel}
        className={s.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="calm-district-title"
      >
        {/* the bar: the district's category, and close */}
        <header className={s.bar}>
          <p className={s.category}>{t.categories[i]}</p>
          <button ref={closeBtn} type="button" className={s.close} onClick={onClose} aria-label={t.close}>
            <span aria-hidden />
          </button>
        </header>

        <div className={s.scroll} data-lenis-prevent>
          {image && (
            <div className={s.pic}>
              {/* Now / Concept, just above the picture it changes, so the picture stays clear */}
              <div className={s.view} role="group" aria-label={t.view.label}>
                {(['now', 'concept'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={s.viewBtn}
                    aria-pressed={view === v}
                    onClick={() => setView(v)}
                  >
                    {t.view[v]}
                  </button>
                ))}
              </div>
              <div key={`frame-${i}`} className={`${s.frame} ${s.slide}`} data-dir={dir} data-view={view}>
                {/* the two pictures lie on each other and cross-fade */}
                <span className={s.layer} data-layer="concept">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image} alt="" />
                </span>
                <span className={s.layer} data-layer="now">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={nowImage} alt="" loading="lazy" />
                </span>
              </div>
            </div>
          )}

          {/* the slider: where you are of six, and the arrows to the district before and after */}
          <div className={s.slider}>
            <p className={s.count} aria-live="polite">
              {pad(i + 1)} <span aria-hidden>/</span> {pad(n)}
            </p>
            <div className={s.arrows}>
              {([-1, 1] as const).map((by) => (
                <button
                  key={by}
                  type="button"
                  className={s.arrow}
                  onClick={() => step(by)}
                  aria-label={by < 0 ? t.prev : t.next}
                >
                  <svg viewBox="0 0 24 24" aria-hidden>
                    <path d={by < 0 ? 'M19 12H5m6-6-6 6 6 6' : 'M5 12h14m-6-6 6 6-6 6'} />
                  </svg>
                </button>
              ))}
            </div>
          </div>

          <div key={`words-${i}`} className={s.slide} data-dir={dir}>
            <h3 id="calm-district-title" className={s.title}>
              {name}
            </h3>
            <p className={s.text}>{d.sectors[i]?.text}</p>
          </div>
        </div>

        {/* the site's oval link, as in GMC City now and the masterplan card */}
        <div className={s.foot}>
          <a className={a2.cta} href={t.link.href}>
            <span className={a2.ctaInner}>
              <svg
                className={a2.loop}
                viewBox="0 0 280 100"
                fill="none"
                preserveAspectRatio="none"
                aria-hidden
              >
                <path
                  d="M142 7 C62 11 5 31 7 58 C9 85 88 97 158 92 C228 87 277 64 274 43 C271 27 233 19 196 17"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <span className={a2.ctaText}>{t.link.label}</span>
            </span>
          </a>
          {/* and a quieter second one under it */}
          <a className={s.more} href={t.more.href}>
            {t.more.label}
          </a>
        </div>
      </aside>
    </div>,
    document.body,
  )
}
