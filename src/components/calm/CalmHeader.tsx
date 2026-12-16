import { HeaderAutoHide } from '@/components/hero/HeaderAutoHide'
import { HeaderSurface } from '@/components/hero/HeaderSurface'
import { header, hero } from '@/content/home'

import s from './CalmHeader.module.css'

/**
 * NOT IN USE (15 Dec 2026: /calm went back to the glass header); kept for reference.
 * The calm version's floating header (style from the user's reference): a floating, rounded bar inset from the
 * edges. Left: GMCA and 3D Map as plain words. Middle: the GMC mark. Right: Take a tour, underlined, and
 * Menu in a terracotta pill.
 *   Over pictures and video: a soft dark tint, no blur, cream words, the white mark.
 *   Over flat colour (html[data-nav='solid']): the cream bar, brown words, the colour mark.
 * It slides up out of view while scrolling down and comes back on any scroll up (HeaderAutoHide).
 */
export function CalmHeader() {
  const map = header.nav.find((item) => item.href === '#map')
  return (
    <header className={s.header}>
      <HeaderSurface />
      <HeaderAutoHide />
      <div className={s.bar}>
        <nav className={s.left} aria-label="Authority and map">
          <a className={s.brand} href={header.brand.href} aria-label={header.brand.title}>
            {header.brand.label}
          </a>
          {map && (
            <a className={s.link} href={map.href}>
              {map.label}
            </a>
          )}
        </nav>

        <a className={s.lockup} href="#top" aria-label={header.logoLabel}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={`${s.logo} ${s.logoLight}`} src={header.logo} alt="" width={240} height={240} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={`${s.logo} ${s.logoDark}`}
            src={header.logoOnLight}
            alt=""
            width={238}
            height={240}
          />
        </a>

        <nav className={s.right} aria-label="Primary">
          <a className={`${s.link} ${s.tour}`} href={hero.actions.secondary.href}>
            {hero.actions.secondary.label}
          </a>
          {/* Opens the site menu (menu panel not built yet). */}
          <button type="button" className={s.menu} aria-label={header.menuLabel}>
            <span className={s.menuWord} aria-hidden>
              {header.menuLabel}
            </span>
            <span className={s.bars} aria-hidden>
              <span />
              <span />
            </span>
          </button>
        </nav>
      </div>
    </header>
  )
}
